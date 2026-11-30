import { computed, inject, Injectable } from '@angular/core';
import { RecurringStore } from '../recurring/recurring-store';
import { groupNames } from './plan';
import { PlannedStore } from './planned-store';

@Injectable({ providedIn: 'root' })
export class PlanningGroups {
  private readonly recurring = inject(RecurringStore);
  private readonly planned = inject(PlannedStore);

  readonly names = computed(() =>
    groupNames([...this.recurring.recurring(), ...this.planned.expenses()]),
  );
}
