import { DestroyRef, Directive, ElementRef, inject, input, output } from '@angular/core';
import { canScroll, scrollsVertically } from './contain-scroll';

const DRAG_THRESHOLD = 4;
const OWN_GESTURES = 'textarea, select, input[type="range"], [contenteditable]';

type Gesture = 'pending' | 'sheet' | 'native';

@Directive({
  selector: '[appSheetEdgeDrag]',
})
export class SheetEdgeDrag {
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  readonly appSheetEdgeDrag = input.required<HTMLElement>();
  readonly dragged = output<number>();
  readonly released = output<number>();

  private gesture: Gesture | null = null;
  private target: Element | null = null;
  private startX = 0;
  private startY = 0;
  private startHeight = 0;
  private height = 0;

  constructor() {
    const listeners: [string, (event: TouchEvent) => void][] = [
      ['touchstart', (event) => this.start(event)],
      ['touchmove', (event) => this.move(event)],
      ['touchend', (event) => this.end(event)],
      ['touchcancel', (event) => this.end(event)],
    ];
    for (const [type, listener] of listeners) {
      this.element.addEventListener(type, listener as EventListener, { passive: false });
    }
    inject(DestroyRef).onDestroy(() => {
      for (const [type, listener] of listeners) {
        this.element.removeEventListener(type, listener as EventListener);
      }
    });
  }

  private start(event: TouchEvent): void {
    if (this.gesture === 'sheet') {
      return;
    }
    const target = event.target instanceof Element ? event.target : null;
    if (event.touches.length !== 1 || target?.closest(OWN_GESTURES)) {
      this.gesture = null;
      return;
    }
    this.gesture = 'pending';
    this.target = target;
    this.startX = event.touches[0].clientX;
    this.startY = event.touches[0].clientY;
  }

  private move(event: TouchEvent): void {
    if (this.gesture !== 'pending' && this.gesture !== 'sheet') {
      return;
    }
    const touch = event.touches[0];
    const dx = touch.clientX - this.startX;
    const dy = touch.clientY - this.startY;
    if (this.gesture === 'pending') {
      if (Math.abs(dx) > Math.abs(dy) || !this.pushesPastEdge(dy)) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) >= DRAG_THRESHOLD) {
          this.gesture = 'native';
        }
        return;
      }
      event.preventDefault();
      if (Math.abs(dy) < DRAG_THRESHOLD) {
        return;
      }
      this.gesture = 'sheet';
      this.startHeight = this.appSheetEdgeDrag().getBoundingClientRect().height;
    }
    event.preventDefault();
    this.height = Math.max(0, this.startHeight - dy);
    this.dragged.emit(this.height);
  }

  private end(event: TouchEvent): void {
    if (event.touches.length > 0) {
      return;
    }
    const dragging = this.gesture === 'sheet';
    this.gesture = null;
    this.target = null;
    if (dragging) {
      this.released.emit(event.type === 'touchcancel' ? this.startHeight : this.height);
    }
  }

  private pushesPastEdge(dy: number): boolean {
    if (dy === 0) {
      return false;
    }
    for (
      let node = this.target;
      node && this.element.contains(node);
      node = node === this.element ? null : node.parentElement
    ) {
      if (node instanceof HTMLElement && scrollsVertically(node) && canScroll(node, -dy)) {
        return false;
      }
    }
    return true;
  }
}
