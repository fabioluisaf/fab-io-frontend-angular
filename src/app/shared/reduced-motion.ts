export function prefersReducedMotion(view: Window | null | undefined): boolean {
  return view?.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
}
