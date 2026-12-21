import { DestroyRef, Directive, ElementRef, inject, signal } from '@angular/core';

const HIDE_DELAY_MS = 900;

@Directive({
  selector: '[appAutoHideScrollbar]',
  host: {
    class: 'auto-hide-scrollbar',
    '[class.scrollbar-idle]': 'idle()',
    '(pointerenter)': 'reveal()',
    '(pointermove)': 'keepWhileOnScrollbar($event)',
    '(pointerleave)': 'hideLater()',
    '(scroll)': 'reveal()',
  },
})
export class AutoHideScrollbar {
  private readonly element: HTMLElement = inject(ElementRef).nativeElement;
  private hideTimer: ReturnType<typeof setTimeout> | undefined;

  protected readonly idle = signal(true);

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.hideTimer));
  }

  protected reveal(): void {
    this.idle.set(false);
    this.hideLater();
  }

  protected keepWhileOnScrollbar(event: PointerEvent): void {
    if (event.offsetX < this.element.clientWidth) {
      return;
    }
    this.reveal();
  }

  protected hideLater(): void {
    clearTimeout(this.hideTimer);
    this.hideTimer = setTimeout(() => this.idle.set(true), HIDE_DELAY_MS);
  }
}
