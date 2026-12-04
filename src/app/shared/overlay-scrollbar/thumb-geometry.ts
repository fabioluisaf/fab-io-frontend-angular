export interface ThumbGeometry {
  size: number;
  offset: number;
  ratio: number;
}

const MIN_THUMB_SIZE = 32;

export function thumbGeometry(
  viewport: number,
  content: number,
  scrolled: number,
): ThumbGeometry | null {
  const range = content - viewport;
  if (viewport <= 0 || range <= 1) {
    return null;
  }
  const size = Math.max(MIN_THUMB_SIZE, (viewport * viewport) / content);
  const track = viewport - size;
  const progress = Math.min(1, Math.max(0, scrolled / range));
  return { size, offset: progress * track, ratio: track > 0 ? range / track : 0 };
}
