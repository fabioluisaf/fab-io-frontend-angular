import { ChangeDetectionStrategy, Component, input, model, output } from '@angular/core';
import { PendingOccurrenceCard } from '../../recurring/pending-occurrence-card/pending-occurrence-card';
import { occurrenceKey } from '../../recurring/recurring';
import { CollapsibleSection } from '../../shared/collapsible-section/collapsible-section';
import { withMember } from '../../shared/with-member';
import { DayLabelPipe } from '../day-label-pipe';
import { Expense } from '../expense';
import { ExpenseCard } from '../expense-card/expense-card';
import { ExpenseSection } from '../expense-groups';

@Component({
  selector: 'app-expense-sections',
  imports: [CollapsibleSection, DayLabelPipe, ExpenseCard, PendingOccurrenceCard],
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

  protected readonly occurrenceKey = occurrenceKey;

  protected setOpen(key: string, open: boolean): void {
    this.openSections.update((current) => withMember(current, key, open));
  }

  protected setSelected(id: string, selected: boolean): void {
    this.selectedIds.update((current) => withMember(current, id, selected));
  }
}
