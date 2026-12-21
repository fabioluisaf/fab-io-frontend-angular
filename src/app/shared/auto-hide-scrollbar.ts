import { afterNextRender, DestroyRef, Directive, ElementRef, inject, signal } from '@angular/core';

const HIDE_DELAY_MS = 900;

@Directive({
  selector: '[appAutoHideScrollbar]',
  host: {
    class: 'auto-hide-scrollbar',
    '[class.scrollbar-idle]': 'idle()',
    '(pointerenter)': 'reveal()',
    '(pointermove)': 'keepWhileOnScrollbar($event)',
    '(pointerleave)': 'leave()',
    '(scroll)': 'reveal()',
  },
})
export class AutoHideScrollbar {
  private readonly element: HTMLElement = inject(ElementRef).nativeElement;
  private hideTimer: ReturnType<typeof setTimeout> | undefined;
  private onScrollbar = false;

  protected readonly idle = signal(true);

  constructor() {
    const destroyRef = inject(DestroyRef);
    destroyRef.onDestroy(() => clearTimeout(this.hideTimer));

    afterNextRender(() => {
      const measure = () =>
        this.element.style.setProperty(
          '--scrollbar-size',
          `${this.element.offsetWidth - this.element.clientWidth - this.element.clientLeft * 2}px`,
        );
      measure();
      const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
      observer?.observe(this.element);
      destroyRef.onDestroy(() => observer?.disconnect());
    });
  }

  protected reveal(): void {
    this.idle.set(false);
    this.hideLater();
  }

  protected keepWhileOnScrollbar(event: PointerEvent): void {
    const onScrollbar = this.isOverScrollbar(event);
    if (onScrollbar === this.onScrollbar) {
      return;
    }
    this.onScrollbar = onScrollbar;
    if (onScrollbar) {
      clearTimeout(this.hideTimer);
      this.idle.set(false);
    } else {
      this.hideLater();
    }
  }

  protected leave(): void {
    this.onScrollbar = false;
    this.hideLater();
  }

  protected hideLater(): void {
    clearTimeout(this.hideTimer);
    if (this.onScrollbar) {
      return;
    }
    this.hideTimer = setTimeout(() => this.idle.set(true), HIDE_DELAY_MS);
  }

  private isOverScrollbar({ clientX }: PointerEvent): boolean {
    const { left } = this.element.getBoundingClientRect();
    return clientX >= left + this.element.clientLeft + this.element.clientWidth;
  }
}
