// Widths /api/media/[id]?w= can return; the server snaps other values up to the next one.
export const MEDIA_WIDTHS = [96, 320, 480, 640, 960, 1280] as const;

/** src and srcSet for a stored image, so the browser downloads only the size it displays. */
export function mediaImage(imageId: string, fallbackWidth = 640) {
  const url = (w: number) => `/api/media/${imageId}?w=${w}`;
  return {
    src: url(fallbackWidth),
    srcSet: MEDIA_WIDTHS.filter((w) => w >= 320)
      .map((w) => `${url(w)} ${w}w`)
      .join(", "),
  };
}
