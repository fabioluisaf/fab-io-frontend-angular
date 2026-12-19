import { NgOptimizedImage } from '@angular/common';
import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { LucideSearch, LucideX } from '@lucide/angular';
import { DataChanges } from '../../core/data-changes';
import { PaymentMethod } from '../../payment-methods/payment-method';
import { PaymentMethodsApi } from '../../payment-methods/payment-methods-api';
import { byPaymentTypeThenUsage } from '../../payment-methods/payment-type';
import { DragScroll } from '../../shared/drag-scroll';
import { HorizontalWheelScroll } from '../../shared/horizontal-wheel-scroll';
import { textValue } from '../../shared/input-value';
import { mediaMatches } from '../../shared/media-matches';
import { matchesText } from '../../shared/text-search';
import { uniqueId } from '../../shared/unique-id';
import { WIDE_SCREEN_QUERY } from '../../shared/wide-screen';
import { ExpenseFilter, filterKey } from '../expense';
import { ExpenseFilters } from '../expense-filters';
import { ExpensesApi } from '../expenses-api';

@Component({
  selector: 'app-expense-filter-options',
  imports: [DragScroll, HorizontalWheelScroll, LucideSearch, LucideX, NgOptimizedImage],
  templateUrl: './expense-filter-options.html',
  styleUrl: './expense-filter-options.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.wrap]': 'wrap()' },
})
export class ExpenseFilterOptions {
  private readonly paymentMethodsApi = inject(PaymentMethodsApi);
  private readonly expensesApi = inject(ExpensesApi);
  private readonly expenseFilters = inject(ExpenseFilters);
  private readonly dataChanges = inject(DataChanges);

  readonly wrap = input(false, { transform: booleanAttribute });

  protected readonly id = uniqueId('filtros');
  protected readonly wide = mediaMatches(WIDE_SCREEN_QUERY);
  protected readonly textValue = textValue;
  protected readonly methodQuery = signal('');
  protected readonly categoryQuery = signal('');

  protected readonly methods = rxResource({
    params: () => ({ version: this.dataChanges.paymentMethods() }),
    stream: () => this.paymentMethodsApi.list(),
  });
  protected readonly categories = rxResource({
    params: () => ({ version: this.dataChanges.expenses() }),
    stream: () => this.expensesApi.listCategories(),
  });

  private readonly activeKeys = computed(
    () => new Set(this.expenseFilters.active().map((filter) => filterKey(filter))),
  );
  protected readonly pickedMethods = computed(() => this.countPicked('payment'));
  protected readonly pickedCategories = computed(() => this.countPicked('category'));
  protected readonly visibleMethods = computed(() => {
    const methods = this.methods.hasValue() ? this.methods.value() : [];
    const usage = new Map(methods.map((method) => [method.id, method.usageCount]));

    return methods
      .filter(
        (method) =>
          matchesText(method.name, this.methodQuery()) ||
          matchesText(method.institution.name, this.methodQuery()),
      )
      .sort(byPaymentTypeThenUsage(usage));
  });
  protected readonly visibleCategories = computed(() =>
    (this.categories.hasValue() ? this.categories.value() : [])
      .filter((category) => matchesText(category, this.categoryQuery()))
      .sort((a, b) => a.localeCompare(b, 'pt-BR', { sensitivity: 'base' })),
  );

  clearSearch(): void {
    this.methodQuery.set('');
    this.categoryQuery.set('');
  }

  protected isActive(filter: ExpenseFilter): boolean {
    return this.activeKeys().has(filterKey(filter));
  }

  protected methodFilter(method: PaymentMethod): ExpenseFilter {
    return {
      kind: 'payment',
      id: method.id,
      label: method.name,
      institution: method.institution,
    };
  }

  protected categoryFilter(category: string): ExpenseFilter {
    return { kind: 'category', id: category, label: category };
  }

  protected toggle(filter: ExpenseFilter): void {
    this.expenseFilters.toggle(filter);
  }

  protected clear(kind: ExpenseFilter['kind']): void {
    this.expenseFilters.clearKind(kind);
  }

  private countPicked(kind: ExpenseFilter['kind']): number {
    return this.expenseFilters.active().filter((filter) => filter.kind === kind).length;
  }
}
