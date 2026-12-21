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
import { ControlBarState } from '../../control-bar/control-bar-state';
import { DataChanges } from '../../core/data-changes';
import { EditRequest, EditRequests } from '../../core/edit-requests';
import { BottomSheet } from '../../shared/bottom-sheet/bottom-sheet';
import { RecurringForm } from '../../recurring/recurring-form/recurring-form';
import { ExpenseForm } from '../expense-form/expense-form';

const TITLES: Readonly<Record<EditRequest['kind'], string>> = {
  'new-expense': 'Novo gasto',
  expense: 'Editar gasto',
  'copy-expense': 'Copiar gasto',
  recurring: 'Editar recorrente',
  'copy-recurring': 'Copiar recorrente',
  'new-recurring': 'Planejar gasto',
};

const EXPENSE_KINDS: ReadonlySet<EditRequest['kind']> = new Set([
  'new-expense',
  'expense',
  'copy-expense',
]);

@Component({
  selector: 'app-creation-sheet',
  imports: [BottomSheet, ExpenseForm, RecurringForm],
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
  private readonly recurringForm = viewChild(RecurringForm);
  private readonly request = signal<EditRequest | null>(null);
  protected readonly sheetOpened = signal(false);
  private readonly newEntryName = computed(() => {
    const kind = this.request()?.kind;
    if (kind === 'new-expense') {
      return this.expenseForm()?.nameInput();
    }
    return kind === 'new-recurring' ? this.recurringForm()?.nameInput() : undefined;
  });

  protected readonly title = computed(() => {
    const request = this.request();
    if (request?.kind === 'new-recurring' && request.onlyRecurring) {
      return 'Novo recorrente';
    }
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
      if (this.request()) {
        this.controlBar.show();
      }
    });
    effect(() => {
      const name = this.newEntryName();
      if (this.sheetOpened() && name && untracked(() => this.sheet().windowed())) {
        name.nativeElement.focus();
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

  protected saved(request: EditRequest): void {
    if (EXPENSE_KINDS.has(request.kind)) {
      this.dataChanges.expenseSaved();
    } else {
      this.dataChanges.recurringSaved();
    }
    this.sheet().close();
  }

  protected onClosed(): void {
    this.sheetOpened.set(false);
    this.request.set(null);
    this.controlBar.show();
  }

  private show(request: EditRequest): void {
    this.request.set(request);
    this.sheet().open();
    this.controlBar.hide();
  }
}
