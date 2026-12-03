/**
 * `{ width, height }` for an <img> from a size the server attached to the content
 * (`imageSize` / `size`, see image-size.ts), or nothing when it is unknown. Kept apart
 * from image-size.ts so client components can use it without bundling the size list.
 */
export function dims(size: unknown): { width?: number; height?: number } {
  return Array.isArray(size) && size.length === 2 ? { width: size[0], height: size[1] } : {};
}

/**
 * Props for a next/image that should cover its (positioned) container. With a known size
 * the image gets real width/height and is stretched over the container exactly like
 * `fill` does; without one it falls back to `fill`.
 */
export function coverProps(size: unknown) {
  const d = dims(size);
  return d.width
    ? { ...d, style: { position: 'absolute' as const, inset: 0, width: '100%', height: '100%' } }
    : { fill: true as const };
}
