import { CurrencyPipe, DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  inject,
  input,
  linkedSignal,
  output,
} from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { map, switchMap, timer } from 'rxjs';
import { Expense, nameFilter } from '../../expenses/expense';
import { ExpensesApi } from '../../expenses/expenses-api';
import { textValue } from '../../shared/input-value';
import { lastLoadedValue } from '../../shared/resource-value';

const RESULTS = 20;
const TYPING_PAUSE_MS = 250;

@Component({
  selector: 'app-expense-link-picker',
  imports: [CurrencyPipe, DatePipe],
  templateUrl: './expense-link-picker.html',
  styleUrl: './expense-link-picker.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ExpenseLinkPicker {
  private readonly api = inject(ExpensesApi);
  protected readonly textValue = textValue;

  readonly name = input.required<string>();
  readonly disabled = input(false);
  readonly picked = output<Expense>();

  protected readonly query = linkedSignal(() => this.name());
  protected readonly expenses = rxResource({
    params: () => this.query().trim(),
    stream: ({ params }) =>
      timer(TYPING_PAUSE_MS).pipe(
        switchMap(() => this.api.list('realized', 0, RESULTS, params ? [nameFilter(params)] : [])),
        map(({ items }) => items.filter(({ installment }) => installment === null)),
      ),
  });
  protected readonly results = lastLoadedValue(this.expenses);
}
