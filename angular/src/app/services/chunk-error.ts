// Errores típicos al cargar un chunk lazy que ya no existe tras un deploy (Chrome, Firefox, Safari, webpack)
const CHUNK_ERROR_RE = /ChunkLoadError|Failed to fetch dynamically imported module|error loading dynamically imported module|Importing a module script failed|is not a valid JavaScript MIME type|Loading chunk [\w-]+ failed/i;

export function isChunkLoadError(error: any): boolean {
  return CHUNK_ERROR_RE.test(`${error?.name ?? ''} ${error?.message ?? ''}`);
}
