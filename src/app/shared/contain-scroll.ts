import { Directive } from '@angular/core';

@Directive({
  selector: '[appContainScroll]',
  host: {
    '(wheel)': 'keepWheelInside($event)',
    '[style.overscroll-behavior]': '"contain"',
  },
})
export class ContainScroll {
  protected keepWheelInside(event: WheelEvent): void {
    const element = event.currentTarget as HTMLElement;
    if (innerScrollerTakes(event, element)) {
      return;
    }
    if (!canScroll(element, event.deltaY)) {
      event.preventDefault();
    }
  }
}

function innerScrollerTakes(event: WheelEvent, container: HTMLElement): boolean {
  for (
    let node = event.target instanceof Element ? event.target : null;
    node && node !== container;
    node = node.parentElement
  ) {
    if (node instanceof HTMLElement && scrollsVertically(node) && canScroll(node, event.deltaY)) {
      return true;
    }
  }
  return false;
}

export function scrollsVertically(element: HTMLElement): boolean {
  const overflow = element.ownerDocument.defaultView?.getComputedStyle(element).overflowY;
  return overflow === 'auto' || overflow === 'scroll';
}

export function canScroll(element: HTMLElement, deltaY: number): boolean {
  if (element.scrollHeight <= element.clientHeight) {
    return false;
  }
  return deltaY < 0
    ? element.scrollTop > 0
    : element.scrollTop + element.clientHeight < element.scrollHeight - 1;
}
