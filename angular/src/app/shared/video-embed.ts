/**
 * Devuelve la URL para incrustar en un iframe un video de Drive, YouTube o Vimeo,
 * o null si el enlace no es de un formato reconocido.
 */
export function urlVideoIncrustable(url: string | null | undefined): string | null {
  if (!url) return null;

  const drive = url.match(/^https?:\/\/drive\.google\.com\/(?:file\/d\/|[^#]*[?&]id=)([\w-]+)/);
  if (drive) return `https://drive.google.com/file/d/${drive[1]}/preview`;

  const youtube = url.match(/^https?:\/\/(?:www\.)?(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([\w-]+)/);
  if (youtube) return `https://www.youtube.com/embed/${youtube[1]}`;

  const vimeo = url.match(/^https?:\/\/(?:www\.)?vimeo\.com\/(\d+)/);
  if (vimeo) return `https://player.vimeo.com/video/${vimeo[1]}`;

  return null;
}
