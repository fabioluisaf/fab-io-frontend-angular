import { formatDate } from '@angular/common';
import {
  afterNextRender,
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  Injector,
  input,
  linkedSignal,
  LOCALE_ID,
  output,
  signal,
  viewChild,
} from '@angular/core';
import {
  LucideCalendar,
  LucideCalendarRange,
  LucideChevronLeft,
  LucideChevronRight,
} from '@lucide/angular';
import { SlidingIndicator } from '../sliding-indicator';
import { uniqueId } from '../unique-id';
import { addMonths, isoDate, isoMonth, parseIsoDate, todayIsoDate } from '../iso-date';
import { DateRow } from './date-row';

export type DateFieldMode = 'date' | 'month';

interface CalendarDay {
  iso: string;
  day: number;
  label: string;
}

interface CalendarMonthBlock {
  key: string;
  title: string;
  offset: number;
  days: CalendarDay[];
}

interface MonthRange {
  start: string;
  count: number;
}

interface CalendarMonth {
  value: string;
  short: string;
  label: string;
}

interface ViewPosition {
  year: number;
  month: number;
}

const WEEKDAYS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
const MONTHS_BEFORE = 12;
const MONTHS_AFTER = 24;
const MONTHS_PER_EXTENSION = 12;
const EXTENSION_EDGE_PX = 600;

function positionOf(value: string): ViewPosition | null {
  const match = /^(\d{4})-(\d{2})/.exec(value);
  return match ? { year: Number(match[1]), month: Number(match[2]) - 1 } : null;
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function rangeAround(month: string): MonthRange {
  return { start: addMonths(month, -MONTHS_BEFORE), count: MONTHS_BEFORE + MONTHS_AFTER + 1 };
}

@Component({
  selector: 'app-date-field',
  imports: [
    LucideCalendar,
    LucideCalendarRange,
    LucideChevronLeft,
    LucideChevronRight,
    SlidingIndicator,
  ],
  templateUrl: './date-field.html',
  styleUrl: './date-field.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': 'position()' },
})
export class DateField {
  private readonly locale = inject(LOCALE_ID);
  private readonly row = inject(DateRow, { optional: true });
  private readonly injector = inject(Injector);
  private readonly trigger = viewChild.required<ElementRef<HTMLButtonElement>>('trigger');
  private readonly scroller = viewChild<ElementRef<HTMLElement>>('scroller');

  readonly label = input.required<string>();
  readonly labelNote = input<string | null>(null);
  readonly value = input('');
  readonly mode = input<DateFieldMode>('date');
  readonly emptyLabel = input('Selecione');
  readonly clearLabel = input<string | null>(null);
  readonly hint = input<string | null>(null);
  readonly error = input<string | null>(null);
  readonly startOpen = input(false);
  readonly valueChange = output<string>();

  protected readonly id = uniqueId('data');
  protected readonly weekdays = WEEKDAYS;
  protected readonly description = computed(() => {
    const ids = [
      ...(this.error() || this.labelNote() ? [`${this.id}-aviso`] : []),
      ...(this.hint() ? [`${this.id}-detalhe`] : []),
    ];
    return ids.join(' ') || null;
  });
  private readonly expanded = linkedSignal(() => this.startOpen());
  protected readonly open = computed(
    () => this.expanded() && (this.row?.lastOpened() ?? this.id) === this.id,
  );
  protected readonly position = computed(() => this.row?.positionOf(this.id) ?? 'single');
  protected readonly today = todayIsoDate();

  protected readonly view = linkedSignal<string, ViewPosition>({
    source: () => this.value(),
    computation: (value, previous) => {
      const today = new Date();
      return (
        positionOf(value) ??
        previous?.value ?? { year: today.getFullYear(), month: today.getMonth() }
      );
    },
  });

  protected readonly display = computed(() => {
    const position = positionOf(this.value());
    if (!position) {
      return this.emptyLabel();
    }
    const format = this.mode() === 'month' ? 'MMM y' : 'd MMM y';
    return formatDate(parseIsoDate(this.value()), format, this.locale).replaceAll('.', '');
  });

  protected readonly title = computed(() => String(this.view().year));

  private readonly range = signal<MonthRange>(rangeAround(this.anchorMonth()));
  private pendingAnchor: string | null = this.anchorMonth();
  private extending = false;

  protected readonly calendarMonths = computed<CalendarMonthBlock[]>(() => {
    const { start, count } = this.range();
    const first = parseIsoDate(start);
    const formatter = new Intl.DateTimeFormat(this.locale, { dateStyle: 'full' });
    return Array.from({ length: count }, (_, index) => {
      const firstDay = new Date(first.getFullYear(), first.getMonth() + index, 1);
      const year = firstDay.getFullYear();
      const month = firstDay.getMonth();
      const length = new Date(year, month + 1, 0).getDate();
      return {
        key: isoMonth(year, month + 1),
        title: capitalize(this.formatMonth(year, month, 'long')),
        offset: firstDay.getDay() + 1,
        days: Array.from({ length }, (_, day) => {
          const date = new Date(year, month, day + 1);
          return { iso: isoDate(date), day: day + 1, label: formatter.format(date) };
        }),
      };
    });
  });

  protected readonly months = computed<CalendarMonth[]>(() => {
    const { year } = this.view();
    return Array.from({ length: 12 }, (_, month) => ({
      value: isoMonth(year, month + 1),
      short: this.formatMonth(year, month, 'short').replace('.', ''),
      label: this.formatMonth(year, month, 'long'),
    }));
  });

  constructor() {
    this.row?.register(this.id);
    inject(DestroyRef).onDestroy(() => this.row?.unregister(this.id));

    afterRenderEffect(() => {
      const scroller = this.scroller()?.nativeElement;

      if (scroller && this.pendingAnchor) {
        this.scrollToMonth(scroller, this.pendingAnchor);
      }
    });
  }

  protected toggle(): void {
    this.expanded.set(!this.open());

    if (this.expanded()) {
      const anchor = this.anchorMonth();
      this.range.set(rangeAround(anchor));
      this.pendingAnchor = anchor;
      this.row?.markOpened(this.id);
    }
  }

  protected step(direction: number): void {
    this.view.update(({ year, month }) => ({ year: year + direction, month }));
  }

  protected onScroll(scroller: HTMLElement): void {
    if (this.extending) {
      return;
    }

    if (scroller.scrollTop < EXTENSION_EDGE_PX) {
      this.extendBefore(scroller);
    } else if (
      scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight <
      EXTENSION_EDGE_PX
    ) {
      this.range.update(({ start, count }) => ({ start, count: count + MONTHS_PER_EXTENSION }));
    }
  }

  protected pick(value: string): void {
    this.valueChange.emit(value);
    this.close();
  }

  protected pickRelative(daysAgo: number): void {
    const date = new Date();
    date.setDate(date.getDate() - daysAgo);
    this.pick(isoDate(date));
  }

  protected close(): void {
    this.expanded.set(false);
    this.trigger().nativeElement.focus();
  }

  private extendBefore(scroller: HTMLElement): void {
    const height = scroller.scrollHeight;
    this.extending = true;
    this.range.update(({ start, count }) => ({
      start: addMonths(start, -MONTHS_PER_EXTENSION),
      count: count + MONTHS_PER_EXTENSION,
    }));

    afterNextRender(
      () => {
        scroller.scrollTop += scroller.scrollHeight - height;
        this.extending = false;
      },
      { injector: this.injector },
    );
  }

  private scrollToMonth(scroller: HTMLElement, month: string): void {
    const section = scroller.querySelector<HTMLElement>(`[data-month="${month}"]`);
    this.pendingAnchor = null;

    if (section) {
      scroller.scrollTop = section.offsetTop;
    }
  }

  private anchorMonth(): string {
    const position = positionOf(this.value());

    if (position) {
      return isoMonth(position.year, position.month + 1);
    }

    return todayIsoDate().slice(0, 7);
  }

  private formatMonth(year: number, month: number, style: 'long' | 'short'): string {
    const options: Intl.DateTimeFormatOptions =
      style === 'long' ? { month: 'long', year: 'numeric' } : { month: 'short' };
    return new Intl.DateTimeFormat(this.locale, options).format(new Date(year, month, 1));
  }
}
