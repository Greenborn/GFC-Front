import { inject, Injectable } from '@angular/core';
import { NavigationEnd, NavigationError, NavigationStart, Router } from '@angular/router';
import { SwUpdate } from '@angular/service-worker';
import { environment } from '../../environments/environment';
import { isChunkLoadError } from './chunk-error';
import {
  hasPendingRequests,
  hasUnsavedInput,
  installUnsavedWorkTracking,
  resetUnsavedInput,
} from './unsaved-work';

// Clave de sessionStorage: limita los reintentos de recarga para evitar bucles
const RELOAD_GUARD_KEY = 'gfc-reload-guard';
const CHECK_INTERVAL_MS = 5 * 60 * 1000;
const MAX_ATTEMPTS = 3;
const RETRY_DELAY_MS = 60 * 1000;
const RETRY_RESET_MS = 60 * 60 * 1000;

/**
 * Momento en que se detecta o aplica una actualización:
 * - startup / visibility: se recarga si no hay trabajo del usuario en pantalla
 * - background (intervalo, reconexión): además solo si la pestaña está oculta
 * - navigation: el usuario ya está dejando la pantalla actual
 */
type Moment = 'startup' | 'visibility' | 'background' | 'navigation';

interface ReloadGuard {
  id: string;
  attempts: number;
  at: number;
}

/**
 * Compara el buildId embebido en el bundle con el publicado en /version.json.
 * Si el servidor tiene un build distinto, el cliente quedó con una versión vieja
 * (típicamente servida desde cache del navegador o del service worker) y se recarga
 * limpiando el service worker y los caches. Nunca se recarga con peticiones de
 * escritura en curso; con datos sin enviar, se espera a la próxima navegación.
 */
@Injectable({ providedIn: 'root' })
export class VersionCheckService {
  private readonly router = inject(Router);
  private readonly swUpdate = inject(SwUpdate, { optional: true });

  private pendingBuildId: string | null = null;
  private reloading = false;

  start(): void {
    // En desarrollo no hay version.json desplegado ni service worker
    if (!environment.production) return;

    installUnsavedWorkTracking();

    this.router.events.subscribe(e => {
      if (e instanceof NavigationStart) {
        if (this.pendingBuildId) this.applyUpdate('navigation', e.url);
      } else if (e instanceof NavigationEnd) {
        resetUnsavedInput();
      } else if (e instanceof NavigationError && isChunkLoadError(e.error)) {
        this.check('navigation', e.url);
      }
    });

    if (this.swUpdate?.isEnabled) {
      this.swUpdate.versionUpdates.subscribe(e => {
        if (e.type === 'VERSION_INSTALLATION_FAILED') {
          console.warn('[Version] El service worker no pudo instalar la versión nueva', e.error);
        }
        if (e.type === 'VERSION_READY' || e.type === 'VERSION_INSTALLATION_FAILED') {
          this.check('background');
        }
      });
      // Al service worker le faltan archivos que ya no están en el servidor: la app no puede seguir
      this.swUpdate.unrecoverable.subscribe(e => {
        console.warn('[Version] Cache irrecuperable', e.reason);
        this.reload(`unrecoverable-${environment.buildId}`);
      });
    }

    this.check('startup');
    setInterval(() => this.check('background'), CHECK_INTERVAL_MS);
    // En ambas direcciones: al ocultarse no se interrumpe al usuario, y al volver
    // a primer plano una app instalada puede llevar días sin recargarse
    document.addEventListener('visibilitychange', () => this.check('visibility'));
    window.addEventListener('online', () => this.check('background'));
  }

  /** Lo usa el manejo de errores cuando falla la carga de un chunk lazy (build viejo referenciando archivos borrados). */
  checkAfterChunkError(): void {
    this.check('startup');
  }

  private async check(moment: Moment, targetUrl?: string): Promise<void> {
    try {
      const res = await fetch(`version.json?ngsw-bypass=true&t=${Date.now()}`, { cache: 'no-store' });
      if (!res.ok) return;

      const remote = await res.json();
      if (!remote?.buildId) return;

      if (remote.buildId === environment.buildId) {
        this.pendingBuildId = null;
        this.removeReloadParam();
        return;
      }

      this.pendingBuildId = remote.buildId;
      await this.applyUpdate(moment, targetUrl);
    } catch {
      // Sin red o JSON inválido: se reintenta en el próximo chequeo
    }
  }

  private async applyUpdate(moment: Moment, targetUrl?: string): Promise<void> {
    if (!this.pendingBuildId || !this.canReload(moment)) return;
    await this.reload(this.pendingBuildId, targetUrl);
  }

  private canReload(moment: Moment): boolean {
    if (hasPendingRequests()) return false;
    if (moment === 'navigation') return true;
    if (moment === 'background' && !document.hidden) return false;
    return !hasUnsavedInput();
  }

  private async reload(id: string, targetUrl?: string): Promise<void> {
    if (this.reloading) return;

    const guard = this.readGuard(id);
    const elapsed = Date.now() - guard.at;
    if (guard.attempts >= MAX_ATTEMPTS && elapsed < RETRY_RESET_MS) return;
    if (guard.attempts > 0 && elapsed < RETRY_DELAY_MS) return;

    this.reloading = true;
    // Sin acceso al servidor, borrar los caches dejaría la app sin poder abrir
    if (!(await this.isServerReachable())) {
      this.reloading = false;
      return;
    }

    const attempts = guard.attempts >= MAX_ATTEMPTS ? 1 : guard.attempts + 1;
    this.saveGuard({ id, attempts, at: Date.now() });
    await this.clearServiceWorkersAndCaches();

    // Cambiar el query fuerza una carga completa del documento (un cambio solo en el hash no recarga)
    const hash = targetUrl ? `#${targetUrl}` : location.hash;
    location.href = `${location.pathname}?_v=${encodeURIComponent(id)}.${attempts}${hash}`;
  }

  private async isServerReachable(): Promise<boolean> {
    try {
      const res = await fetch(`index.html?ngsw-bypass=true&t=${Date.now()}`, { cache: 'no-store' });
      return res.ok;
    } catch {
      return false;
    }
  }

  private async clearServiceWorkersAndCaches(): Promise<void> {
    try {
      if ('serviceWorker' in navigator) {
        const registrations = await navigator.serviceWorker.getRegistrations();
        await Promise.all(registrations.map(r => r.unregister()));
      }
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map(k => caches.delete(k)));
      }
    } catch {
      // Si falla la limpieza igual recargamos; el guard evita bucles
    }
  }

  private readGuard(id: string): ReloadGuard {
    try {
      const guard: ReloadGuard = JSON.parse(sessionStorage.getItem(RELOAD_GUARD_KEY) ?? 'null');
      return guard?.id === id ? guard : { id, attempts: 0, at: 0 };
    } catch {
      // sessionStorage no disponible: si la URL indica que ya se intentó, no insistir
      const tried = new URLSearchParams(location.search).get('_v')?.startsWith(`${id}.`);
      return { id, attempts: tried ? MAX_ATTEMPTS : 0, at: tried ? Date.now() : 0 };
    }
  }

  private saveGuard(guard: ReloadGuard): void {
    try {
      sessionStorage.setItem(RELOAD_GUARD_KEY, JSON.stringify(guard));
    } catch {
      // Sin sessionStorage el límite lo da el parámetro _v de la URL
    }
  }

  private removeReloadParam(): void {
    const params = new URLSearchParams(location.search);
    if (!params.has('_v')) return;
    params.delete('_v');
    const query = params.toString();
    history.replaceState(history.state, '', `${location.pathname}${query ? `?${query}` : ''}${location.hash}`);
  }
}
