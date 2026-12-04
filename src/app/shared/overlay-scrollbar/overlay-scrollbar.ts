import { DOCUMENT } from '@angular/common';
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  signal,
} from '@angular/core';
import { thumbGeometry } from './thumb-geometry';

const HIDE_DELAY_MS = 900;

interface DragStart {
  pointerY: number;
  scrollY: number;
  ratio: number;
}

@Component({
  selector: 'app-overlay-scrollbar',
  templateUrl: './overlay-scrollbar.html',
  styleUrl: './overlay-scrollbar.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    'aria-hidden': 'true',
    '[class.scrollable]': 'scrollable()',
    '[class.visible]': 'visible()',
    '[class.dragging]': 'dragging()',
  },
})
export class OverlayScrollbar {
  private readonly document = inject(DOCUMENT);
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  private dragStart: DragStart | null = null;
  private ratio = 0;

  protected readonly scrollable = signal(false);
  protected readonly scrolling = signal(false);
  protected readonly hovering = signal(false);
  protected readonly dragging = signal(false);
  protected readonly visible = computed(
    () => this.scrolling() || this.hovering() || this.dragging(),
  );

  constructor() {
    const view = this.document.defaultView;
    const destroyRef = inject(DestroyRef);
    let frame = 0;
    let hideTimer: ReturnType<typeof setTimeout> | undefined;
    const measure = () => {
      frame = 0;
      this.measure();
    };
    const schedule = () => {
      frame ||= requestAnimationFrame(measure);
    };
    const onScroll = () => {
      schedule();
      this.scrolling.set(true);
      clearTimeout(hideTimer);
      hideTimer = setTimeout(() => this.scrolling.set(false), HIDE_DELAY_MS);
    };

    afterNextRender(() => {
      view?.addEventListener('scroll', onScroll, { passive: true });
      view?.addEventListener('resize', schedule);
      const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(schedule);
      const content = this.host.parentElement;
      if (content) {
        observer?.observe(content);
      }
      this.measure();
      destroyRef.onDestroy(() => {
        view?.removeEventListener('scroll', onScroll);
        view?.removeEventListener('resize', schedule);
        observer?.disconnect();
        cancelAnimationFrame(frame);
        clearTimeout(hideTimer);
      });
    });
  }

  protected startDrag(event: PointerEvent): void {
    const view = this.document.defaultView;
    if (!view || event.button !== 0) {
      return;
    }
    event.preventDefault();
    (event.target as HTMLElement).setPointerCapture(event.pointerId);
    this.dragStart = { pointerY: event.clientY, scrollY: view.scrollY, ratio: this.ratio };
    this.dragging.set(true);
  }

  protected drag(event: PointerEvent): void {
    const start = this.dragStart;
    if (!start) {
      return;
    }
    const top = start.scrollY + (event.clientY - start.pointerY) * start.ratio;
    this.document.defaultView?.scrollTo({ top, behavior: 'instant' });
  }

  protected endDrag(): void {
    this.dragStart = null;
    this.dragging.set(false);
  }

  private measure(): void {
    const view = this.document.defaultView;
    if (!view) {
      return;
    }
    const geometry = thumbGeometry(
      view.innerHeight,
      this.document.documentElement.scrollHeight,
      view.scrollY,
    );
    this.scrollable.set(geometry !== null);
    if (!geometry) {
      return;
    }
    this.ratio = geometry.ratio;
    this.host.style.setProperty('--thumb-size', `${geometry.size}px`);
    this.host.style.setProperty('--thumb-offset', `${geometry.offset}px`);
  }
}
