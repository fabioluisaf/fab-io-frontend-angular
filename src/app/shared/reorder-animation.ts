import { prefersReducedMotion } from './reduced-motion';

export const REORDER_DURATION_MS = 420;

const KEY_ATTRIBUTE = 'data-reorder-key';

export function animateReorder(
  container: HTMLElement | undefined,
  change: () => void,
  render: () => void,
): void {
  const before = container ? positions(container) : new Map<string, number>();
  change();
  render();
  if (!container || prefersReducedMotion(container.ownerDocument.defaultView)) {
    return;
  }
  for (const [key, element] of items(container)) {
    const previous = before.get(key);
    const delta = previous === undefined ? 0 : previous - element.getBoundingClientRect().top;
    if (Math.abs(delta) >= 1) {
      element.animate?.([{ transform: `translateY(${delta}px)` }, { transform: 'none' }], {
        duration: REORDER_DURATION_MS,
        easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)',
      });
    }
  }
}

function items(container: HTMLElement): [string, HTMLElement][] {
  return [...container.querySelectorAll<HTMLElement>(`[${KEY_ATTRIBUTE}]`)].map((element) => [
    element.getAttribute(KEY_ATTRIBUTE) ?? '',
    element,
  ]);
}

function positions(container: HTMLElement): Map<string, number> {
  return new Map(
    items(container).map(([key, element]) => [key, element.getBoundingClientRect().top]),
  );
}
