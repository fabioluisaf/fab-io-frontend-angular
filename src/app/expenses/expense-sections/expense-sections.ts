import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input, model, output } from '@angular/core';
import { LucideChevronDown } from '@lucide/angular';
import { withMember } from '../../shared/with-member';
import { DayLabelPipe } from '../day-label-pipe';
import { Expense } from '../expense';
import { ExpenseCard } from '../expense-card/expense-card';
import { ExpenseSection } from '../expense-groups';

@Component({
  selector: 'app-expense-sections',
  imports: [CurrencyPipe, DayLabelPipe, ExpenseCard, LucideChevronDown],
  templateUrl: './expense-sections.html',
  styleUrl: './expense-sections.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ExpenseSections {
  readonly sections = input.required<readonly ExpenseSection[]>();
  readonly openSections = model<ReadonlySet<string>>(new Set());
  readonly selectedIds = model<ReadonlySet<string>>(new Set());

  readonly editRequested = output<Expense>();
  readonly copyRequested = output<Expense>();
  readonly realizeRequested = output<Expense>();
  readonly deleteRequested = output<Expense>();

  protected sectionToggled(key: string, event: Event): void {
    const { open } = event.target as HTMLDetailsElement;
    if (open !== this.openSections().has(key)) {
      this.openSections.update((current) => withMember(current, key, open));
    }
  }

  protected setSelected({ id }: Expense, selected: boolean): void {
    this.selectedIds.update((current) => withMember(current, id, selected));
  }
}
