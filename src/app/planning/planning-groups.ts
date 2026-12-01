import { computed, inject, Injectable } from '@angular/core';
import { RecurringStore } from '../recurring/recurring-store';
import { groupNames } from './plan';

@Injectable({ providedIn: 'root' })
export class PlanningGroups {
  private readonly recurring = inject(RecurringStore);

  readonly names = computed(() => groupNames(this.recurring.recurring()));
}
