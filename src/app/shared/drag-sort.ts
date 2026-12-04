const DROP_DURATION_MS = 180;
const EDGE_SCROLL_ZONE = 48;
const EDGE_SCROLL_STEP = 12;

export interface Slot {
  top: number;
  height: number;
}

interface Drag {
  list: HTMLElement;
  rows: HTMLElement[];
  slots: Slot[];
  from: number;
  to: number;
  grabOffset: number;
}

export function shiftFor(index: number, from: number, to: number, height: number): number {
  if (from < to && index > from && index <= to) {
    return -height;
  }
  if (to < from && index >= to && index < from) {
    return height;
  }
  return 0;
}

export function dropIndex(slots: readonly Slot[], from: number, center: number): number {
  return slots.filter((slot, index) => index !== from && slot.top + slot.height / 2 < center)
    .length;
}

function scrollParent(element: HTMLElement): HTMLElement | null {
  for (let parent = element.parentElement; parent; parent = parent.parentElement) {
    const { overflowY } = getComputedStyle(parent);
    if (overflowY === 'auto' || overflowY === 'scroll') {
      return parent;
    }
  }
  return null;
}

export class DragSort {
  private drag: Drag | null = null;

  constructor(
    private readonly rowSelector: string,
    private readonly scrollOrigin: HTMLElement,
  ) {}

  start(event: PointerEvent, list: HTMLElement, from: number): void {
    const rows = [...list.querySelectorAll<HTMLElement>(this.rowSelector)];
    const row = rows[from];
    if (!row) {
      return;
    }
    (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
    const slots = rows.map(({ offsetTop, offsetHeight }) => ({
      top: offsetTop,
      height: offsetHeight,
    }));
    this.drag = {
      list,
      rows,
      slots,
      from,
      to: from,
      grabOffset: event.clientY - list.getBoundingClientRect().top - slots[from].top,
    };
    list.classList.add('sorting');
    row.classList.add('dragging');
  }

  move(event: PointerEvent): void {
    const drag = this.drag;
    if (!drag) {
      return;
    }
    scrollNearEdges(this.scrollOrigin, event.clientY);
    const { list, rows, slots, from } = drag;
    const dragged = slots[from];
    const top = event.clientY - list.getBoundingClientRect().top - drag.grabOffset;
    drag.to = dropIndex(slots, from, top + dragged.height / 2);
    rows[from].style.translate = `0 ${top - dragged.top}px`;
    rows.forEach((row, index) => {
      if (index !== from) {
        const shift = shiftFor(index, from, drag.to, dragged.height);
        row.style.translate = shift === 0 ? '' : `0 ${shift}px`;
      }
    });
  }

  end(apply: (from: number, to: number) => void): void {
    const drag = this.drag;
    this.drag = null;
    if (!drag) {
      return;
    }
    const row = drag.rows[drag.from];
    const before = row.getBoundingClientRect().top;
    drag.list.classList.remove('sorting');
    row.classList.remove('dragging');
    drag.rows.forEach((item) => (item.style.translate = ''));
    apply(drag.from, drag.to);
    const delta = before - row.getBoundingClientRect().top;
    if (Math.abs(delta) >= 1) {
      row.animate?.([{ translate: `0 ${delta}px` }, { translate: '0 0' }], {
        duration: DROP_DURATION_MS,
        easing: 'ease-out',
      });
    }
  }
}

function scrollNearEdges(origin: HTMLElement, pointerY: number): void {
  const body = scrollParent(origin);
  if (!body) {
    return;
  }
  const { top, bottom } = body.getBoundingClientRect();
  if (pointerY < top + EDGE_SCROLL_ZONE) {
    body.scrollTop -= EDGE_SCROLL_STEP;
  } else if (pointerY > bottom - EDGE_SCROLL_ZONE) {
    body.scrollTop += EDGE_SCROLL_STEP;
  }
}
