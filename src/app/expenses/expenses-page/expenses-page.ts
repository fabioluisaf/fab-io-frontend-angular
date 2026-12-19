import { CurrencyPipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  linkedSignal,
  LOCALE_ID,
  signal,
  viewChild,
} from '@angular/core';
import { LucideFunnel, LucidePlus } from '@lucide/angular';
import { ControlBarState } from '../../control-bar/control-bar-state';
import { AccountService } from '../../core/account';
import { Connectivity } from '../../core/connectivity';
import { DataChanges } from '../../core/data-changes';
import { EditRequests } from '../../core/edit-requests';
import { ContainScroll } from '../../shared/contain-scroll';
import { BottomSheet } from '../../shared/bottom-sheet/bottom-sheet';
import { SwipeUp } from '../../shared/swipe-up';
import { FilteredTotal } from '../../shared/filtered-total/filtered-total';
import { ExpenseFilter } from '../expense';
import { ExpenseFilterBar } from '../expense-filter-bar/expense-filter-bar';
import { ExpenseFilterOptions } from '../expense-filter-options/expense-filter-options';
import { ExpenseFilterSheet } from '../expense-filter-sheet/expense-filter-sheet';
import { ExpenseFilters } from '../expense-filters';
import { ExpenseListSelection } from '../expense-list-selection';
import { ExpenseNameSearch } from '../expense-name-search/expense-name-search';
import { ExpenseList } from '../expense-list/expense-list';
import { MonthStrip } from '../../shared/month-strip/month-strip';
import { OpenInvoice } from '../../invoices/open-invoice';
import { OpenInvoiceCard } from '../../invoices/open-invoice-card/open-invoice-card';
import { monthSummary } from '../month-summary';
import { MonthTotals } from '../month-totals/month-totals';
import { SelectionTotal } from '../selection-total/selection-total';
import { currentPeriodKey, formatPeriodLabel, UNDATED_PERIOD_KEY } from '../timeline';
import { mediaMatches } from '../../shared/media-matches';
import { WIDE_SCREEN_QUERY } from '../../shared/wide-screen';
import { onChange } from '../../shared/on-change';

const FILTER_COLUMN_QUERY = '(min-width: 90rem)';

type SheetContent = 'totals' | 'invoice';

@Component({
  selector: 'app-expenses-page',
  imports: [
    CurrencyPipe,
    ContainScroll,
    BottomSheet,
    SwipeUp,
    ExpenseFilterBar,
    ExpenseFilterOptions,
    ExpenseFilterSheet,
    ExpenseList,
    ExpenseNameSearch,
    FilteredTotal,
    LucideFunnel,
    LucidePlus,
    MonthStrip,
    MonthTotals,
    OpenInvoiceCard,
    SelectionTotal,
  ],
  templateUrl: './expenses-page.html',
  styleUrl: './expenses-page.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [OpenInvoice, ExpenseListSelection],
})
export class ExpensesPage {
  private readonly locale = inject(LOCALE_ID);
  private readonly controlBar = inject(ControlBarState);
  private readonly expenseFilters = inject(ExpenseFilters);
  private readonly sheet = viewChild.required(BottomSheet);
  private readonly list = viewChild.required(ExpenseList);
  private readonly filterSheet = viewChild.required(ExpenseFilterSheet);
  private readonly dataVersion = inject(DataChanges).expenses;
  private readonly accounts = inject(AccountService);
  private readonly connection = inject(Connectivity).expenses;

  protected readonly editRequests = inject(EditRequests);
  protected readonly selection = inject(ExpenseListSelection);
  protected readonly createDisabled = computed(
    () => !this.accounts.canEdit() || this.connection.offline(),
  );

  protected readonly activePeriod = signal<string | null>(null);
  protected readonly period = linkedSignal<string | null, string>({
    source: this.activePeriod,
    computation: (active, previous) =>
      active === UNDATED_PERIOD_KEY
        ? (previous?.value ?? currentPeriodKey())
        : (active ?? currentPeriodKey()),
  });
  protected readonly periodLabel = computed(() => formatPeriodLabel(this.period(), this.locale));
  protected readonly openInvoice = inject(OpenInvoice);
  protected readonly sheetOpen = signal(false);
  protected readonly sheetContent = signal<SheetContent>('totals');
  protected readonly wide = mediaMatches(WIDE_SCREEN_QUERY);
  protected readonly filterColumn = mediaMatches(FILTER_COLUMN_QUERY);
  protected readonly filters = this.expenseFilters.active;
  protected readonly showFilterBar = computed(
    () => this.filters().length > 0 && !this.filterColumn(),
  );
  protected readonly pickedFilters = computed(
    () => this.filters().filter((filter) => filter.kind !== 'name').length,
  );
  protected readonly summary = monthSummary(this.period, () => !this.wide());

  constructor() {
    inject(DestroyRef).onDestroy(() => this.controlBar.show());
    onChange(this.wide, () => this.closeSheet());
    onChange(this.filterColumn, () => {
      this.closeSheet();
      this.filterSheet().close();
    });
    onChange(this.dataVersion, () => this.selection.clear());
    onChange(this.filters, () => this.selection.clear());
  }

  protected selectMonth(key: string): void {
    this.list().jumpTo(key);
  }

  protected toggleFilter(filter: ExpenseFilter): void {
    this.expenseFilters.toggle(filter);
  }

  protected clearFilters(): void {
    this.expenseFilters.clear();
  }

  protected openSheet(content: SheetContent): void {
    this.sheetContent.set(content);
    this.sheetOpen.set(true);
    this.sheet().open();
    this.controlBar.hide();
  }

  protected closeSheet(): void {
    this.sheet().close();
  }

  protected onSheetClosed(): void {
    this.sheetOpen.set(false);
    this.controlBar.show();
  }
}
