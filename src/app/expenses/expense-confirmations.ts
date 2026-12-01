import { inject, LOCALE_ID, Signal } from '@angular/core';
import { tap } from 'rxjs';
import { DataChanges } from '../core/data-changes';
import { ConfirmDialog } from '../shared/confirm-dialog/confirm-dialog';
import { todayIsoDate } from '../shared/iso-date';
import { deleteConfirmation } from './delete-confirmation';
import { Expense } from './expense';
import { ExpensesApi } from './expenses-api';
import { realizeConfirmation } from './realize-confirmation';

export function expenseConfirmations(dialog: Signal<ConfirmDialog>) {
  const api = inject(ExpensesApi);
  const dataChanges = inject(DataChanges);
  const locale = inject(LOCALE_ID);

  return {
    realize: (expense: Expense): void =>
      dialog().open(
        realizeConfirmation(expense, locale, () =>
          api.realize(expense, todayIsoDate()).pipe(tap(() => dataChanges.expenseSaved())),
        ),
      ),
    delete: (expense: Expense): void =>
      dialog().open(
        deleteConfirmation(expense, () =>
          api.delete(expense).pipe(tap(() => dataChanges.expenseSaved())),
        ),
      ),
  };
}
