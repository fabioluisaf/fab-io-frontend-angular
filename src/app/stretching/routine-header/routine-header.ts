import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideChevronLeft, LucideListOrdered, LucidePencil, LucidePlus } from '@lucide/angular';
import { RoutineCover } from '../routine-cover/routine-cover';
import { durationLabel, Routine } from '../stretch';

export type RoutinePanel = 'details' | 'list' | 'add';

@Component({
  selector: 'app-routine-header',
  imports: [
    LucideChevronLeft,
    LucideListOrdered,
    LucidePencil,
    LucidePlus,
    RouterLink,
    RoutineCover,
  ],
  templateUrl: './routine-header.html',
  styleUrl: './routine-header.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RoutineHeader {
  private readonly toolbar = viewChild<ElementRef<HTMLElement>>('toolbar');
  private readonly coverBox = viewChild<ElementRef<HTMLElement>>('coverBox');

  readonly routine = input.required<Routine>();
  readonly panelRequested = output<RoutinePanel>();

  protected readonly duration = computed(() => {
    const seconds = this.routine().seconds;
    return seconds > 0 ? `cerca de ${durationLabel(seconds)}` : null;
  });
  protected readonly stuck = signal(false);

  constructor() {
    const host: HTMLElement = inject(ElementRef).nativeElement;
    let frame = 0;
    const update = () => {
      frame = 0;
      const height = this.coverBox()?.nativeElement.offsetHeight ?? 0;
      const progress = height > 0 ? Math.min(1, Math.max(0, window.scrollY / height)) : 0;
      host.style.setProperty('--cover-progress', progress.toFixed(3));
      const toolbar = this.toolbar()?.nativeElement;
      this.stuck.set(
        !!toolbar &&
          window.scrollY > 0 &&
          toolbar.getBoundingClientRect().top <= parseFloat(getComputedStyle(toolbar).top) + 1,
      );
    };
    const onScroll = () => {
      frame ||= requestAnimationFrame(update);
    };
    afterNextRender(() => {
      window.addEventListener('scroll', onScroll, { passive: true });
      update();
    });
    inject(DestroyRef).onDestroy(() => {
      window.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(frame);
    });
  }
}
