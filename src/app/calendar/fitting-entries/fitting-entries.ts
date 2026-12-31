import {
  afterNextRender,
  afterRenderEffect,
  DestroyRef,
  Directive,
  ElementRef,
  inject,
  input,
  signal,
} from '@angular/core';
import { CalendarEntry } from '../calendar';

@Directive({
  selector: '[appFittingEntries]',
  exportAs: 'fittingEntries',
})
export class FittingEntries {
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  private readonly fitting = signal(Infinity);
  private readonly lastEnd = signal(0);

  readonly entries = input.required<readonly CalendarEntry[] | null>({
    alias: 'appFittingEntries',
  });

  readonly count = this.fitting.asReadonly();
  readonly end = this.lastEnd.asReadonly();

  constructor() {
    const destroyRef = inject(DestroyRef);

    afterRenderEffect({
      read: () => {
        this.entries();
        this.measure();
      },
    });

    afterNextRender(() => {
      const observer =
        typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => this.measure());
      observer?.observe(this.host);
      destroyRef.onDestroy(() => observer?.disconnect());
    });
  }

  private measure(): void {
    const footer = this.host.querySelector<HTMLElement>('.day-footer');
    if (!this.entries() || !footer) {
      this.fitting.set(Infinity);
      return;
    }
    const limit = this.host.clientHeight - footer.offsetHeight;
    const entries = this.host.querySelectorAll<HTMLElement>('.entry:not(.entry-ghost)');
    const ends = Array.from(entries, (entry) => entry.offsetTop + entry.offsetHeight);
    const firstCut = ends.findIndex((end) => end > limit);
    const shown = firstCut === -1 ? Infinity : Math.max(0, firstCut - 1);
    this.fitting.set(shown);
    this.lastEnd.set(ends[shown - 1] ?? 0);
  }
}
