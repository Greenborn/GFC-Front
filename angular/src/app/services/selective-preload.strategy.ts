import { inject, Injectable } from '@angular/core';
import { PreloadingStrategy, Route, Router } from '@angular/router';
import { EMPTY, Observable, lastValueFrom } from 'rxjs';

/**
 * Preloading selectivo: solo precarga rutas marcadas con `data: { preload: true }`,
 * una a la vez, en tiempo ocioso del navegador y sin competir con una navegación activa.
 * Se omite si el usuario tiene ahorro de datos activo o una conexión muy lenta.
 */
@Injectable({ providedIn: 'root' })
export class SelectivePreloadStrategy implements PreloadingStrategy {
  private readonly router = inject(Router);

  private readonly queued = new Set<Route>();
  private queue: Promise<void> = Promise.resolve();

  preload(route: Route, load: () => Observable<unknown>): Observable<unknown> {
    if (route.data?.['preload'] !== true || !this.connectionAllowsPreload()) {
      return EMPTY;
    }

    if (this.queued.has(route)) {
      return EMPTY;
    }
    this.queued.add(route);

    // Encola la carga para que las rutas se descarguen de a una (nunca en paralelo).
    const task = this.queue.then(async () => {
      await this.waitForIdle();
      await this.waitForNoNavigation();
      try {
        await lastValueFrom(load(), { defaultValue: null });
      } catch {
        // Si falla la precarga no interesa: la navegación real volverá a intentar la carga.
        this.queued.delete(route);
      }
    });
    this.queue = task;

    return EMPTY;
  }

  private connectionAllowsPreload(): boolean {
    const connection = (navigator as Navigator & {
      connection?: { saveData?: boolean; effectiveType?: string };
    }).connection;

    if (!connection) {
      return true;
    }
    if (connection.saveData === true) {
      return false;
    }
    return connection.effectiveType !== 'slow-2g' && connection.effectiveType !== '2g';
  }

  private waitForIdle(): Promise<void> {
    return new Promise(resolve => {
      const ric = (window as Window & {
        requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      }).requestIdleCallback;

      if (typeof ric === 'function') {
        ric(() => resolve(), { timeout: 2000 });
      } else {
        setTimeout(resolve, 200);
      }
    });
  }

  // Espera mientras haya una navegación en curso para no competir con el usuario.
  private async waitForNoNavigation(): Promise<void> {
    while (this.router.getCurrentNavigation() !== null) {
      await new Promise(resolve => setTimeout(resolve, 300));
    }
  }
}
