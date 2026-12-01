const ACTIVE_LINE_PX = 96;

export interface ListEdges {
  startReached: boolean;
  endReached: boolean;
}

export function activeSectionIndex(
  sections: readonly Element[],
  view: Window,
  { startReached, endReached }: ListEdges,
): number {
  const root = view.document.documentElement;
  if (startReached && view.scrollY <= 0) {
    return 0;
  }
  const atBottom = view.scrollY + view.innerHeight >= root.scrollHeight - 1;
  const safeAreaTop = Number.parseFloat(view.getComputedStyle(root).scrollPaddingTop) || 0;
  const index = sections.findIndex(
    (section) => section.getBoundingClientRect().bottom > ACTIVE_LINE_PX + safeAreaTop,
  );
  return (endReached && atBottom) || index === -1 ? sections.length - 1 : index;
}
