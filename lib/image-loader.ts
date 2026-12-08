/**
 * next/image loader for a site whose images are already resized files in /public (no image optimizer on Cloudflare Workers).
 * Every poster has a 200px-wide copy next to it (name.w200.webp, made by scripts/lib/images.ts), so 1x screens and phones
 * download about a third of the bytes; wider requests get the 320px original. Other artwork is served as it is.
 */
export default function imageLoader({ src, width }: { src: string; width: number; quality?: number }): string {
  return width <= 200 && /^\/images\/posters\/.+\.webp$/.test(src) ? src.replace(/\.webp$/, ".w200.webp") : src;
}
