import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  LOCALE_ID,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { MonthStrip } from '../../shared/month-strip/month-strip';
import { ExpenseFilter } from '../expense';
import { ExpenseFilters } from '../expense-filters';
import { monthSummary } from '../month-summary';
import { MonthTotals } from '../month-totals/month-totals';
import { currentPeriodKey, formatPeriodLabel } from '../timeline';
import { TotalsBreakdown } from '../totals-breakdown/totals-breakdown';

@Component({
  selector: 'app-totals-page',
  imports: [MonthStrip, MonthTotals, RouterLink, TotalsBreakdown],
  templateUrl: './totals-page.html',
  styleUrl: './totals-page.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TotalsPage {
  private readonly locale = inject(LOCALE_ID);
  private readonly expenseFilters = inject(ExpenseFilters);

  protected readonly filters = this.expenseFilters.active;
  protected readonly period = signal(currentPeriodKey());
  protected readonly periodLabel = computed(() => formatPeriodLabel(this.period(), this.locale));
  protected readonly summary = monthSummary(this.period);

  protected toggleFilter(filter: ExpenseFilter): void {
    this.expenseFilters.toggle(filter);
  }

  protected clearFilters(): void {
    this.expenseFilters.clear();
  }
}
