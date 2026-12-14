import { ChangeDetectionStrategy, Component, inject, signal, viewChild } from '@angular/core';
import { ControlBarState } from '../../control-bar/control-bar-state';
import { BottomSheet } from '../../shared/bottom-sheet/bottom-sheet';
import { ExpenseFilterOptions } from '../expense-filter-options/expense-filter-options';

@Component({
  selector: 'app-expense-filter-sheet',
  imports: [BottomSheet, ExpenseFilterOptions],
  templateUrl: './expense-filter-sheet.html',
  styleUrl: './expense-filter-sheet.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ExpenseFilterSheet {
  private readonly controlBar = inject(ControlBarState);
  private readonly sheet = viewChild.required(BottomSheet);
  private readonly options = viewChild(ExpenseFilterOptions);

  protected readonly requested = signal(false);

  open(): void {
    this.requested.set(true);
    this.sheet().open();
    this.controlBar.hide();
  }

  close(): void {
    this.sheet().close();
  }

  protected onClosed(): void {
    this.options()?.clearSearch();
    this.controlBar.show();
  }
}
