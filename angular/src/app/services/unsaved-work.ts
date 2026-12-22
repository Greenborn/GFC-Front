/**
 * Detecta trabajo del usuario que una recarga automática destruiría:
 * datos cargados en un formulario, archivos elegidos, modales abiertos o
 * peticiones que modifican datos (altas, subidas de fotos) todavía en curso.
 */

// El envío de logs no es trabajo del usuario: no debe frenar una actualización
const IGNORED_URL_RE = /\/api\/console-log/;
const SAFE_METHOD_RE = /^(GET|HEAD|OPTIONS)$/i;

let pendingRequests = 0;
let edited = false;
let installed = false;

export function installUnsavedWorkTracking(): void {
  if (installed) return;
  installed = true;

  const markEdited = () => { edited = true; };
  for (const type of ['input', 'change', 'drop']) {
    document.addEventListener(type, markEdited, true);
  }
  // En móviles, abrir el selector de archivos o la cámara deja la página oculta
  // antes de que exista un evento "change"
  document.addEventListener('click', e => {
    if (e.target instanceof HTMLInputElement && e.target.type === 'file') markEdited();
  }, true);

  trackXhr();
  trackFetch();
}

/** Se llama al completar una navegación: lo escrito en la pantalla anterior ya no está. */
export function resetUnsavedInput(): void {
  edited = false;
}

export function hasPendingRequests(): boolean {
  return pendingRequests > 0;
}

export function hasUnsavedInput(): boolean {
  return edited || document.querySelector('.modal.show') !== null;
}

function isMutation(method: string, url: string): boolean {
  return !SAFE_METHOD_RE.test(method) && !IGNORED_URL_RE.test(url);
}

// axios y HttpClient usan XMLHttpRequest
function trackXhr(): void {
  const tracked = new WeakMap<XMLHttpRequest, boolean>();
  const open = XMLHttpRequest.prototype.open;
  const send = XMLHttpRequest.prototype.send;

  XMLHttpRequest.prototype.open = function (this: XMLHttpRequest, ...args: any[]) {
    tracked.set(this, isMutation(String(args[0]), String(args[1])));
    return (open as any).apply(this, args);
  } as typeof open;

  XMLHttpRequest.prototype.send = function (this: XMLHttpRequest, body?: any) {
    if (tracked.get(this)) {
      pendingRequests++;
      this.addEventListener('loadend', () => { pendingRequests--; }, { once: true });
    }
    return send.call(this, body);
  };
}

function trackFetch(): void {
  const originalFetch = window.fetch;

  window.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
    const request = input instanceof Request ? input : null;
    const method = init?.method ?? request?.method ?? 'GET';
    const url = request ? request.url : String(input);
    const promise = originalFetch.call(window, input, init);

    if (isMutation(method, url)) {
      pendingRequests++;
      const done = () => { pendingRequests--; };
      promise.then(done, done);
    }
    return promise;
  };
}
