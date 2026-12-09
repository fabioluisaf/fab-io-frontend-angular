import { CurrencyPipe, DOCUMENT } from '@angular/common';
import {
  afterNextRender,
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  input,
  LOCALE_ID,
  output,
  signal,
  viewChildren,
} from '@angular/core';
import { EditRequests } from '../../core/edit-requests';
import { DayHeading } from '../../expenses/day-heading/day-heading';
import { DayLabelPipe } from '../../expenses/day-label-pipe';
import { Expense } from '../../expenses/expense';
import { ExpenseCard } from '../../expenses/expense-card/expense-card';
import { formatMonthTitle, formatPeriodLabel, toScrubberMarks } from '../../expenses/timeline';
import { PendingOccurrenceCard } from '../../recurring/pending-occurrence-card/pending-occurrence-card';
import { activeSectionIndex } from '../../shared/active-section';
import { InViewport } from '../../shared/in-viewport';
import { TimelineScrubber } from '../../shared/timeline-scrubber/timeline-scrubber';
import { planDays, PlanEntry, planMonths } from '../plan';

const PAGE_SIZE = 50;

@Component({
  selector: 'app-planned-list',
  imports: [
    CurrencyPipe,
    DayHeading,
    DayLabelPipe,
    ExpenseCard,
    InViewport,
    PendingOccurrenceCard,
    TimelineScrubber,
  ],
  templateUrl: './planned-list.html',
  styleUrl: './planned-list.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(window:scroll)': 'updateActiveMonth()',
  },
})
export class PlannedList {
  private readonly document = inject(DOCUMENT);
  private readonly injector = inject(Injector);
  private readonly locale = inject(LOCALE_ID);
  protected readonly editRequests = inject(EditRequests);
  private readonly dayElements = viewChildren<ElementRef<HTMLElement>>('day');

  readonly entries = input.required<readonly PlanEntry[]>();
  readonly realizeRequested = output<Expense>();
  readonly deleteRequested = output<Expense>();

  protected readonly loadMargin = '600px 0px 600px 0px';
  private readonly shownCount = signal(PAGE_SIZE);
  protected readonly hasMore = computed(() => this.shownCount() < this.entries().length);
  protected readonly days = computed(() => planDays(this.entries().slice(0, this.shownCount())));
  private readonly months = computed(() => planMonths(this.entries()));
  private readonly monthsByKey = computed(
    () => new Map(this.months().map((month) => [month.month, month])),
  );
  protected readonly marks = computed(() =>
    toScrubberMarks(
      this.months().map(({ month, offset }) => ({
        key: month,
        label: formatPeriodLabel(month, this.locale),
        offset,
      })),
      this.entries().length,
    ),
  );
  protected readonly activeMonth = signal<string | null>(null);

  constructor() {
    afterRenderEffect(() => {
      this.dayElements();
      this.updateActiveMonth();
    });
  }

  protected monthTitle(month: string): string {
    return formatMonthTitle(`${month}-01`, this.locale);
  }

  protected monthOf(key: string) {
    return this.monthsByKey().get(key);
  }

  protected showMore(visible: boolean): void {
    if (visible) {
      this.shownCount.update((count) => count + PAGE_SIZE);
    }
  }

  protected jumpTo(month: string): void {
    const offset = this.monthOf(month)?.offset ?? 0;
    this.activeMonth.set(month);
    this.shownCount.update((count) => Math.max(count, offset + PAGE_SIZE));
    afterNextRender(
      () => {
        const index = this.days().findIndex((day) => day.month === month);
        this.dayElements()[index]?.nativeElement.scrollIntoView({ block: 'start' });
      },
      { injector: this.injector },
    );
  }

  protected updateActiveMonth(): void {
    const view = this.document.defaultView;
    const days = this.days();
    if (!view || days.length === 0) {
      return;
    }
    const sections = this.dayElements().map(({ nativeElement }) => nativeElement);
    const index = activeSectionIndex(sections, view, {
      startReached: true,
      endReached: !this.hasMore(),
    });
    this.activeMonth.set(days[index]?.month ?? null);
  }
}
