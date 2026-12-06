import {
  DestroyRef,
  Directive,
  DOCUMENT,
  ElementRef,
  inject,
  input,
  output,
  signal,
} from '@angular/core';

const DRAG_THRESHOLD = 4;

@Directive({
  selector: '[appDragScroll]',
  host: {
    class: 'drag-scroll',
    '[class.dragging]': 'dragging()',
    '(pointerdown)': 'start($event)',
    '(dragstart)': '$event.preventDefault()',
  },
})
export class DragScroll {
  readonly dragScrollAxis = input<'x' | 'y'>('x');
  readonly dragScrollEnd = output<void>();

  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly document = inject(DOCUMENT);
  private pointerId: number | null = null;
  private startPosition = 0;
  private startScroll = 0;
  private suppressClick = false;
  protected readonly dragging = signal(false);

  private readonly onMove = (event: PointerEvent) => this.move(event);
  private readonly onEnd = (event: PointerEvent) => this.end(event);

  constructor() {
    const swallowClick = (event: MouseEvent) => {
      if (this.suppressClick) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    this.element.addEventListener('click', swallowClick, { capture: true });
    inject(DestroyRef).onDestroy(() => {
      this.element.removeEventListener('click', swallowClick, { capture: true });
      this.stopListening();
    });
  }

  protected start(event: PointerEvent): void {
    if (event.pointerType !== 'mouse' || event.button !== 0) {
      return;
    }
    this.pointerId = event.pointerId;
    this.startPosition = this.position(event);
    this.startScroll = this.scroll();
    this.document.addEventListener('pointermove', this.onMove);
    this.document.addEventListener('pointerup', this.onEnd);
    this.document.addEventListener('pointercancel', this.onEnd);
  }

  private move(event: PointerEvent): void {
    if (event.pointerId !== this.pointerId) {
      return;
    }
    const distance = this.position(event) - this.startPosition;
    if (!this.dragging()) {
      if (Math.abs(distance) < DRAG_THRESHOLD) {
        return;
      }
      this.dragging.set(true);
      this.element.setPointerCapture?.(event.pointerId);
    }
    event.preventDefault();
    this.scrollTo(this.startScroll - distance);
  }

  private end(event: PointerEvent): void {
    if (event.pointerId !== this.pointerId) {
      return;
    }
    this.pointerId = null;
    this.stopListening();
    if (this.element.hasPointerCapture?.(event.pointerId)) {
      this.element.releasePointerCapture(event.pointerId);
    }
    if (this.dragging()) {
      this.dragging.set(false);
      this.suppressClick = true;
      setTimeout(() => (this.suppressClick = false));
      this.dragScrollEnd.emit();
    }
  }

  private vertical(): boolean {
    return this.dragScrollAxis() === 'y';
  }

  private position(event: PointerEvent): number {
    return this.vertical() ? event.clientY : event.clientX;
  }

  private scroll(): number {
    return this.vertical() ? this.element.scrollTop : this.element.scrollLeft;
  }

  private scrollTo(value: number): void {
    if (this.vertical()) {
      this.element.scrollTop = value;
    } else {
      this.element.scrollLeft = value;
    }
  }

  private stopListening(): void {
    this.document.removeEventListener('pointermove', this.onMove);
    this.document.removeEventListener('pointerup', this.onEnd);
    this.document.removeEventListener('pointercancel', this.onEnd);
  }
}
