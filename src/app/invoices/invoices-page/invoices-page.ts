import { CurrencyPipe, NgOptimizedImage, NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  linkedSignal,
  LOCALE_ID,
  signal,
  viewChild,
} from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { LucideChevronDown, LucideSearch } from '@lucide/angular';
import { tap } from 'rxjs';
import { DataChanges } from '../../core/data-changes';
import { EditRequests } from '../../core/edit-requests';
import { DayLabelPipe } from '../../expenses/day-label-pipe';
import { Expense, totalAmount } from '../../expenses/expense';
import { ExpenseCard } from '../../expenses/expense-card/expense-card';
import { ExpensesApi } from '../../expenses/expenses-api';
import { deleteConfirmation } from '../../expenses/delete-confirmation';
import { realizeConfirmation } from '../../expenses/realize-confirmation';
import { todayIsoDate } from '../../expenses/timeline';
import { PaymentMethodsApi } from '../../payment-methods/payment-methods-api';
import { ConfirmDialog } from '../../shared/confirm-dialog/confirm-dialog';
import { DragScroll } from '../../shared/drag-scroll';
import { FilteredTotal } from '../../shared/filtered-total/filtered-total';
import { HorizontalWheelScroll } from '../../shared/horizontal-wheel-scroll';
import { lastLoadedValue, valueOr } from '../../shared/resource-value';
import { SegmentedSelector } from '../../shared/segmented-selector/segmented-selector';
import { MonthStrip } from '../../shared/month-strip/month-strip';
import { cardSelection } from '../card-selection';
import { currentInvoice, Invoice } from '../invoice';
import { InvoiceSummary } from '../invoice-summary/invoice-summary';
import {
  categoriesOf,
  entryTotals,
  filterEntries,
  groupInvoiceEntries,
  isFiltering,
} from '../invoice-entries';
import { InvoicesApi } from '../invoices-api';

interface CardInvoices {
  cardId: string | null;
  invoices: Invoice[] | undefined;
}

function withMember<T>(set: ReadonlySet<T>, member: T, present: boolean): ReadonlySet<T> {
  const next = new Set(set);
  if (present) {
    next.add(member);
  } else {
    next.delete(member);
  }
  return next;
}

type SectionKey = 'installments' | 'undated' | 'plannedDays' | 'realizedDays';

@Component({
  selector: 'app-invoices-page',
  imports: [
    ConfirmDialog,
    CurrencyPipe,
    DayLabelPipe,
    DragScroll,
    ExpenseCard,
    FilteredTotal,
    HorizontalWheelScroll,
    InvoiceSummary,
    LucideChevronDown,
    LucideSearch,
    NgOptimizedImage,
    NgTemplateOutlet,
    MonthStrip,
    SegmentedSelector,
  ],
  templateUrl: './invoices-page.html',
  styleUrl: './invoices-page.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.selecting]': 'selectedExpenses().length > 0' },
})
export class InvoicesPage {
  private readonly paymentMethodsApi = inject(PaymentMethodsApi);
  private readonly invoicesApi = inject(InvoicesApi);
  private readonly expensesApi = inject(ExpensesApi);
  private readonly dataChanges = inject(DataChanges);
  private readonly locale = inject(LOCALE_ID);
  private readonly confirmDialog = viewChild.required(ConfirmDialog);

  protected readonly editRequests = inject(EditRequests);
  protected readonly today = todayIsoDate();
  protected readonly nameQuery = signal('');
  private readonly chosenCategories = signal<readonly string[]>([]);

  private readonly methods = rxResource({
    params: () => this.dataChanges.paymentMethods(),
    stream: () => this.paymentMethodsApi.list(),
  });

  private readonly shownMethods = lastLoadedValue(this.methods);

  protected readonly methodsLoaded = computed(() => this.shownMethods() !== undefined);
  private readonly selection = cardSelection(() => this.shownMethods() ?? []);
  protected readonly cards = this.selection.cards;
  protected readonly cardOptions = this.selection.options;
  protected readonly cardId = this.selection.cardId;
  protected readonly card = this.selection.card;

  private readonly invoices = rxResource({
    params: () => {
      const id = this.cardId();
      return id ? { id, version: this.dataChanges.expenses() } : undefined;
    },
    stream: ({ params }) => this.invoicesApi.list(params.id),
  });

  private readonly shownInvoices = linkedSignal<CardInvoices, Invoice[] | undefined>({
    source: () => ({
      cardId: this.cardId(),
      invoices: valueOr(this.invoices, undefined),
    }),
    computation: ({ cardId, invoices }, previous) =>
      invoices ?? (previous?.source.cardId === cardId ? previous.value : undefined),
  });

  protected readonly invoicesLoaded = computed(() => this.shownInvoices() !== undefined);
  protected readonly invoiceList = computed(() => this.shownInvoices() ?? []);
  protected readonly invoiceId = linkedSignal<Invoice[], string | null>({
    source: () => this.invoiceList(),
    computation: (invoices, previous) =>
      invoices.find(({ id }) => id === previous?.value)?.id ??
      currentInvoice(invoices, this.today)?.id ??
      null,
  });
  protected readonly invoice = computed(
    () => this.invoiceList().find(({ id }) => id === this.invoiceId()) ?? null,
  );
  protected readonly invoiceMonths = computed(() =>
    this.invoiceList().map(({ dueDate }) => dueDate.slice(0, 7)),
  );
  protected readonly selectedMonth = computed(() => this.invoice()?.dueDate.slice(0, 7) ?? '');
  protected readonly direction = linkedSignal<number, 'forward' | 'back'>({
    source: () => this.invoiceList().findIndex(({ id }) => id === this.invoiceId()),
    computation: (index, previous) => (previous && index < previous.source ? 'back' : 'forward'),
  });

  private readonly entries = rxResource({
    params: () => {
      const id = this.invoiceId();
      return id ? { id, version: this.dataChanges.expenses() } : undefined;
    },
    stream: ({ params }) => this.expensesApi.listByInvoice(params.id),
  });

  private readonly shownEntries = lastLoadedValue(this.entries);

  protected readonly entriesLoaded = computed(() => this.shownEntries() !== undefined);
  protected readonly entriesStale = computed(() => this.entries.isLoading());
  protected readonly realized = computed(() => this.shownEntries()?.realized ?? []);
  protected readonly planned = computed(() => this.shownEntries()?.planned ?? []);
  protected readonly plannedTotal = computed(() => totalAmount(this.planned()));

  protected readonly allEntries = computed(() => [...this.realized(), ...this.planned()]);
  protected readonly categories = computed(() => categoriesOf(this.allEntries()));
  protected readonly selectedCategories = computed(() =>
    this.chosenCategories().filter((category) => this.categories().includes(category)),
  );
  private readonly entryFilter = computed(() => ({
    name: this.nameQuery(),
    categories: this.selectedCategories(),
  }));
  protected readonly filtering = computed(() => isFiltering(this.entryFilter()));
  protected readonly filteredEntries = computed(() =>
    filterEntries(this.allEntries(), this.entryFilter()),
  );
  protected readonly filteredTotals = computed(() => entryTotals(this.filteredEntries()));
  protected readonly groups = computed(() => groupInvoiceEntries(this.filteredEntries()));

  private readonly openSections = signal<ReadonlySet<SectionKey>>(new Set());

  protected isOpen(section: SectionKey): boolean {
    return this.openSections().has(section);
  }

  protected sectionToggled(section: SectionKey, event: Event): void {
    const open = (event.target as HTMLDetailsElement).open;
    if (open === this.isOpen(section)) {
      return;
    }
    this.openSections.update((current) => withMember(current, section, open));
  }

  private readonly selectedIds = linkedSignal<string | null, ReadonlySet<string>>({
    source: () => this.invoiceId(),
    computation: () => new Set<string>(),
  });
  protected readonly selectedExpenses = computed(() =>
    this.allEntries().filter(({ id }) => this.selectedIds().has(id)),
  );
  protected readonly selectedTotal = computed(() => totalAmount(this.selectedExpenses()));

  protected isSelected(expense: Expense): boolean {
    return this.selectedIds().has(expense.id);
  }

  protected setSelected(expense: Expense, selected: boolean): void {
    this.selectedIds.update((current) => withMember(current, expense.id, selected));
  }

  protected clearSelection(): void {
    this.selectedIds.set(new Set());
  }

  protected toggleCategory(category: string): void {
    this.chosenCategories.update((current) =>
      current.includes(category)
        ? current.filter((chosen) => chosen !== category)
        : [...current, category],
    );
  }

  protected clearFilters(): void {
    this.nameQuery.set('');
    this.chosenCategories.set([]);
  }

  protected textValue(event: Event): string {
    return (event.target as HTMLInputElement).value;
  }

  protected selectMonth(month: string): void {
    const invoice = this.invoiceList().find(({ dueDate }) => dueDate.startsWith(month));
    if (invoice) {
      this.invoiceId.set(invoice.id);
    }
  }

  protected confirmRealize(expense: Expense): void {
    this.confirmDialog().open(
      realizeConfirmation(expense, this.locale, () =>
        this.expensesApi
          .realize(expense, this.today)
          .pipe(tap(() => this.dataChanges.expenseSaved())),
      ),
    );
  }

  protected confirmDelete(expense: Expense): void {
    this.confirmDialog().open(
      deleteConfirmation(expense, () =>
        this.expensesApi.delete(expense).pipe(tap(() => this.dataChanges.expenseSaved())),
      ),
    );
  }
}
