import { NgOptimizedImage } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { LucideSearch } from '@lucide/angular';
import { ControlBarState } from '../../control-bar/control-bar-state';
import { DataChanges } from '../../core/data-changes';
import { PaymentMethod } from '../../payment-methods/payment-method';
import { PaymentMethodsApi } from '../../payment-methods/payment-methods-api';
import { byPaymentTypeThenUsage } from '../../payment-methods/payment-type';
import { BottomSheet } from '../../shared/bottom-sheet/bottom-sheet';
import { DragScroll } from '../../shared/drag-scroll';
import { HorizontalWheelScroll } from '../../shared/horizontal-wheel-scroll';
import { textValue } from '../../shared/input-value';
import { matchesText } from '../../shared/text-search';
import { uniqueId } from '../../shared/unique-id';
import { ExpenseFilter, filterKey } from '../expense';
import { ExpenseFilters } from '../expense-filters';
import { ExpensesApi } from '../expenses-api';

@Component({
  selector: 'app-expense-filter-sheet',
  imports: [BottomSheet, DragScroll, HorizontalWheelScroll, LucideSearch, NgOptimizedImage],
  templateUrl: './expense-filter-sheet.html',
  styleUrl: './expense-filter-sheet.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ExpenseFilterSheet {
  private readonly paymentMethodsApi = inject(PaymentMethodsApi);
  private readonly expensesApi = inject(ExpensesApi);
  private readonly expenseFilters = inject(ExpenseFilters);
  private readonly controlBar = inject(ControlBarState);
  private readonly dataChanges = inject(DataChanges);
  private readonly sheet = viewChild.required(BottomSheet);
  private readonly requested = signal(false);

  protected readonly id = uniqueId('filtros');
  protected readonly textValue = textValue;
  protected readonly methodQuery = signal('');
  protected readonly categoryQuery = signal('');

  protected readonly methods = rxResource({
    params: () => (this.requested() ? { version: this.dataChanges.paymentMethods() } : undefined),
    stream: () => this.paymentMethodsApi.list(),
  });
  protected readonly categories = rxResource({
    params: () => (this.requested() ? { version: this.dataChanges.expenses() } : undefined),
    stream: () => this.expensesApi.listCategories(),
  });

  private readonly activeKeys = computed(
    () => new Set(this.expenseFilters.active().map((filter) => filterKey(filter))),
  );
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

  open(): void {
    this.requested.set(true);
    this.sheet().open();
    this.controlBar.hide();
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

  protected onClosed(): void {
    this.methodQuery.set('');
    this.categoryQuery.set('');
    this.controlBar.show();
  }
}
