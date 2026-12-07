import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { LucideCheck } from '@lucide/angular';
import { ControlBarState } from '../../control-bar/control-bar-state';
import { DataChanges } from '../../core/data-changes';
import { EditRequest, EditRequests } from '../../core/edit-requests';
import { BottomSheet } from '../../shared/bottom-sheet/bottom-sheet';
import { RecurringForm } from '../../recurring/recurring-form/recurring-form';
import { ExpenseForm } from '../expense-form/expense-form';

type SheetRequest = EditRequest | { kind: 'new-expense' };

const TITLES: Readonly<Record<SheetRequest['kind'], string>> = {
  'new-expense': 'Novo gasto',
  expense: 'Editar gasto',
  'copy-expense': 'Copiar gasto',
  recurring: 'Editar recorrente',
  'copy-recurring': 'Copiar recorrente',
  'new-recurring': 'Planejar gasto',
};

const EXPENSE_KINDS: ReadonlySet<SheetRequest['kind']> = new Set([
  'new-expense',
  'expense',
  'copy-expense',
]);

@Component({
  selector: 'app-creation-sheet',
  imports: [BottomSheet, ExpenseForm, LucideCheck, RecurringForm],
  templateUrl: './creation-sheet.html',
  styleUrl: './creation-sheet.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CreationSheet {
  private readonly controlBar = inject(ControlBarState);
  private readonly dataChanges = inject(DataChanges);
  private readonly editRequests = inject(EditRequests);
  private readonly sheet = viewChild.required(BottomSheet);
  private readonly expenseForm = viewChild(ExpenseForm);
  private readonly openState = signal(false);
  private readonly request = signal<SheetRequest | null>(null);

  readonly isOpen = this.openState.asReadonly();

  protected readonly title = computed(() => {
    const request = this.request();
    return request ? TITLES[request.kind] : '';
  });
  protected readonly requests = computed(() => {
    const request = this.request();
    return request ? [request] : [];
  });
  protected readonly saveTarget = computed(() => {
    const form = this.expenseForm();
    return form?.ready() ? form : null;
  });

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      if (this.openState()) {
        this.controlBar.show();
      }
    });
    effect(() => {
      const request = this.editRequests.request();
      if (request) {
        untracked(() => {
          this.editRequests.consume();
          this.show(request);
        });
      }
    });
  }

  open(): void {
    this.show({ kind: 'new-expense' });
  }

  protected saved(request: SheetRequest): void {
    if (EXPENSE_KINDS.has(request.kind)) {
      this.dataChanges.expenseSaved();
    } else {
      this.dataChanges.recurringSaved();
    }
    this.sheet().close();
  }

  protected onClosed(): void {
    this.openState.set(false);
    this.request.set(null);
    this.controlBar.show();
  }

  private show(request: SheetRequest): void {
    this.request.set(request);
    this.openState.set(true);
    this.sheet().open();
    this.controlBar.hide();
  }
}
