import { DOCUMENT, formatDate } from '@angular/common';
import {
  afterNextRender,
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  LOCALE_ID,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { DragScroll } from '../drag-scroll';
import { HorizontalWheelScroll } from '../horizontal-wheel-scroll';
import { parseIsoDate } from '../iso-date';
import { mediaMatches } from '../media-matches';
import { prefersReducedMotion } from '../reduced-motion';
import { WIDE_SCREEN_QUERY } from '../wide-screen';

export interface MonthBar {
  amount: number;
  planned?: number;
  description: string;
}

interface MonthOption {
  key: string;
  label: string;
  fullLabel: string;
}

interface YearGroup {
  year: number;
  months: MonthOption[];
}

const NEIGHBOR_MARGIN_PX = 24;
const LIQUID_DURATION_MS = 420;
const LIQUID_KEYFRAMES: Keyframe[] = [
  { scale: '1 1' },
  { scale: '1.3 0.82', offset: 0.5 },
  { scale: '1 1' },
];

@Component({
  selector: 'app-month-strip',
  imports: [HorizontalWheelScroll, DragScroll],
  templateUrl: './month-strip.html',
  styleUrl: './month-strip.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MonthStrip {
  private readonly locale = inject(LOCALE_ID);
  private readonly scroller = viewChild.required<ElementRef<HTMLElement>>('scroller');
  private readonly indicator = viewChild.required<ElementRef<HTMLElement>>('indicator');
  private readonly view = inject(DOCUMENT).defaultView;
  private readonly wide = mediaMatches(WIDE_SCREEN_QUERY);
  private centeredRange: string | null = null;
  private indicatedKey: string | null = null;

  protected readonly canScrollBack = signal(false);
  protected readonly canScrollForward = signal(false);

  readonly label = input('Meses');
  readonly months = input.required<readonly string[]>();
  readonly selected = input.required<string>();
  readonly bars = input<ReadonlyMap<string, MonthBar> | null>(null);
  readonly monthSelected = output<string>();

  private readonly largestBar = computed(() =>
    Math.max(0, ...[...(this.bars()?.values() ?? [])].map(({ amount }) => amount)),
  );
  protected readonly years = computed(() => {
    const groups: YearGroup[] = [];
    for (const key of this.months()) {
      const date = parseIsoDate(key);
      const year = date.getFullYear();
      const option = {
        key,
        label: formatDate(date, 'MMM', this.locale).replaceAll('.', ''),
        fullLabel: formatDate(date, "MMMM 'de' y", this.locale),
      };
      const current = groups.at(-1);
      if (current?.year === year) {
        current.months.push(option);
      } else {
        groups.push({ year, months: [option] });
      }
    }
    return groups;
  });

  constructor() {
    afterRenderEffect(() => {
      const selected = this.selected();
      this.showSelected(this.centeredRange === null ? 'instant' : 'smooth');
      this.placeIndicator(this.indicatedKey !== null && this.indicatedKey !== selected);
      this.indicatedKey = selected;
    });

    const view = this.view;
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      this.updateScrollEdges();
      if (!view?.ResizeObserver) {
        return;
      }
      const observer = new view.ResizeObserver(() => {
        this.showSelected('instant');
        this.placeIndicator(false);
        this.updateScrollEdges();
      });
      observer.observe(this.scroller().nativeElement);
      destroyRef.onDestroy(() => observer.disconnect());
    });
  }

  protected barSize(key: string): number {
    const amount = this.bars()?.get(key)?.amount ?? 0;
    return amount > 0 ? (amount / this.largestBar()) * 100 : 0;
  }

  protected plannedShare(key: string): number {
    const bar = this.bars()?.get(key);
    return bar?.planned && bar.amount > 0 ? Math.min(100, (bar.planned / bar.amount) * 100) : 0;
  }

  protected updateScrollEdges(): void {
    const { scrollLeft, scrollWidth, clientWidth } = this.scroller().nativeElement;
    this.canScrollBack.set(scrollLeft > 1);
    this.canScrollForward.set(scrollLeft + clientWidth < scrollWidth - 1);
  }

  private placeIndicator(animate: boolean): void {
    const indicator = this.indicator().nativeElement;
    const button = this.scroller().nativeElement.querySelector<HTMLElement>(
      `[data-period="${this.selected()}"]`,
    );
    indicator.hidden = !button;
    if (!button) {
      return;
    }
    const liquid = animate && !prefersReducedMotion(this.view);
    indicator.classList.toggle('moving', liquid);
    indicator.style.translate = `${button.offsetLeft}px ${button.offsetTop}px`;
    indicator.style.inlineSize = `${button.offsetWidth}px`;
    indicator.style.blockSize = `${button.offsetHeight}px`;
    if (liquid) {
      indicator.animate?.(LIQUID_KEYFRAMES, {
        duration: LIQUID_DURATION_MS,
        easing: 'ease-in-out',
      });
    }
  }

  private showSelected(behavior: ScrollBehavior): void {
    const range = this.months().join();
    const container = this.scroller().nativeElement;
    const buttons = [...container.querySelectorAll<HTMLElement>('.month')];
    const index = buttons.findIndex(({ dataset }) => dataset['period'] === this.selected());
    if (index === -1 || container.clientWidth === 0) {
      return;
    }
    const button = buttons[index];
    const centered = button.offsetLeft - (container.clientWidth - button.offsetWidth) / 2;
    const keepsScroll = this.wide() && this.centeredRange === range;
    this.centeredRange = range;
    container.scrollTo({
      left: keepsScroll
        ? this.nearestScroll(buttons[index - 1] ?? button, buttons[index + 1] ?? button, centered)
        : centered,
      behavior,
    });
  }

  private nearestScroll(first: HTMLElement, last: HTMLElement, centered: number): number {
    const { scrollLeft, clientWidth } = this.scroller().nativeElement;
    const furthest = first.offsetLeft - NEIGHBOR_MARGIN_PX;
    const closest = last.offsetLeft + last.offsetWidth + NEIGHBOR_MARGIN_PX - clientWidth;
    return closest > furthest ? centered : Math.min(Math.max(scrollLeft, closest), furthest);
  }
}
