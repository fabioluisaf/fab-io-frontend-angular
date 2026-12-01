import { CurrencyPipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  model,
  output,
  signal,
} from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { DataChanges } from '../../core/data-changes';
import { EditRequests } from '../../core/edit-requests';
import { DayLabelPipe } from '../../expenses/day-label-pipe';
import { Expense } from '../../expenses/expense';
import { ExpenseCard } from '../../expenses/expense-card/expense-card';
import { PendingOccurrenceCard } from '../../recurring/pending-occurrence-card/pending-occurrence-card';
import { joinPending } from '../../recurring/recurring';
import { RecurringStore } from '../../recurring/recurring-store';
import { CollapsibleSection } from '../../shared/collapsible-section/collapsible-section';
import { lastLoadedValue } from '../../shared/resource-value';
import { withMember } from '../../shared/with-member';
import { ForecastApi, ForecastMonth } from '../forecast-api';
import { FORECAST_PARTS, ForecastEntry, forecastSections } from '../forecast-sections';

@Component({
  selector: 'app-forecast-month-sections',
  imports: [CollapsibleSection, CurrencyPipe, DayLabelPipe, ExpenseCard, PendingOccurrenceCard],
  templateUrl: './forecast-month-sections.html',
  styleUrls: ['../forecast-colors.css', './forecast-month-sections.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ForecastMonthSections {
  private readonly api = inject(ForecastApi);
  private readonly dataChanges = inject(DataChanges);
  private readonly recurringStore = inject(RecurringStore);
  protected readonly editRequests = inject(EditRequests);

  readonly month = input.required<ForecastMonth>();
  readonly selection = model<ReadonlyMap<string, number>>(new Map());
  readonly realizeRequested = output<Expense>();
  readonly deleteRequested = output<Expense>();

  protected readonly parts = FORECAST_PARTS;
  protected readonly openParts = signal<ReadonlySet<string>>(new Set());
  private readonly period = computed(() => this.month().month);
  private readonly details = rxResource({
    params: () => ({
      period: this.period(),
      recurring: this.dataChanges.recurring(),
      expenses: this.dataChanges.expenses(),
    }),
    stream: ({ params }) => this.api.loadMonth(params.period),
  });
  private readonly shownDetails = lastLoadedValue(this.details);
  protected readonly failed = computed(
    () => this.details.status() === 'error' || this.recurringStore.failed(),
  );
  protected readonly sections = computed(() => {
    const details = this.shownDetails();
    return details && this.recurringStore.loaded()
      ? forecastSections(
          details.expenses,
          joinPending(this.recurringStore.recurring(), details.pending),
        )
      : null;
  });

  protected setOpen(part: string, open: boolean): void {
    this.openParts.update((current) => withMember(current, part, open));
  }

  protected setSelected({ key, amount }: ForecastEntry, selected: boolean): void {
    this.selection.update((current) => {
      const next = new Map(current);
      if (selected) {
        next.set(key, amount);
      } else {
        next.delete(key);
      }
      return next;
    });
  }

  protected reload(): void {
    this.details.reload();
    this.recurringStore.reload();
  }
}
