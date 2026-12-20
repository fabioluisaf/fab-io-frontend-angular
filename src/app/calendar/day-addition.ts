import { computed, inject } from '@angular/core';
import { AccountService } from '../core/account';
import { Connectivity } from '../core/connectivity';
import { CurrentDay } from '../core/current-day';
import { EditRequests } from '../core/edit-requests';

export function dayAddition() {
  const today = inject(CurrentDay).date;
  const accounts = inject(AccountService);
  const connection = inject(Connectivity).expenses;
  const editRequests = inject(EditRequests);
  const plans = (date: string) => date > today();
  return {
    disabled: computed(() => !accounts.canEdit() || connection.offline()),
    label: (date: string) => (plans(date) ? 'Planejar gasto' : 'Novo gasto'),
    add: (date: string) => {
      if (plans(date)) {
        editRequests.newRecurring(null, date);
      } else {
        editRequests.newExpense(date);
      }
    },
  };
}
