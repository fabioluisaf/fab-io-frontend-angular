import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { forkJoin, map, Observable, of, switchMap } from 'rxjs';
import { API_URL, ApiPage, ApiResponse, MAX_PAGE_SIZE, Page, toPage } from '../core/api';
import { PaymentUsageApi } from '../payment-methods/payment-usage-api';
import { DateRange, monthDates } from '../shared/date-range';
import {
  Expense,
  ExpenseFilter,
  ExpenseKind,
  ExpensePeriod,
  FilteredTotals,
  InstallmentPart,
  MonthTotals,
  NewExpense,
} from './expense';
import {
  CategoryTotalDto,
  ExpenseDetailDto,
  ExpenseDto,
  expenseChanges,
  InstallmentPurchaseDto,
  PaymentTotalDto,
  PeriodDto,
  PurchaseDetailDto,
  purchaseChanges,
  toExpense,
  toExpenseBody,
  toInstallmentParts,
  toMonthTotals,
  toPeriod,
  toPurchaseBody,
} from './expense-dto';

export const EXPENSE_PAGE_SIZE = 50;

const LIST_URLS: Readonly<Record<ExpenseKind, string>> = {
  realized: `${API_URL}/gastos`,
  planned: `${API_URL}/gastos/planejados`,
};

const FILTER_PARAMS: Readonly<Record<ExpenseFilter['kind'], string>> = {
  payment: 'metodoPagamentoId',
  category: 'categoria',
  name: 'nome',
};

function withFilters(params: HttpParams, filters: readonly ExpenseFilter[]): HttpParams {
  return filters.reduce(
    (current, filter) => current.append(FILTER_PARAMS[filter.kind], filter.id),
    params,
  );
}

function rangeParams({ start, end }: DateRange): HttpParams {
  return new HttpParams().set('inicio', start).set('fim', end);
}

@Injectable({ providedIn: 'root' })
export class ExpensesApi {
  private readonly http = inject(HttpClient);
  private readonly usage = inject(PaymentUsageApi);

  list(
    kind: ExpenseKind,
    page: number,
    size: number,
    filters: readonly ExpenseFilter[] = [],
  ): Observable<Page<Expense>> {
    const params = withFilters(new HttpParams().set('page', page).set('size', size), filters);
    return this.http
      .get<ApiPage<ExpenseDto>>(LIST_URLS[kind], { params })
      .pipe(map((response) => toPage(response, toExpense)));
  }

  listPeriods(
    kind: ExpenseKind,
    filters: readonly ExpenseFilter[] = [],
  ): Observable<ExpensePeriod[]> {
    return this.http
      .get<ApiResponse<PeriodDto[]>>(`${LIST_URLS[kind]}/periodos`, {
        params: withFilters(new HttpParams(), filters),
      })
      .pipe(map(({ dados }) => dados.map(toPeriod)));
  }

  create(expense: NewExpense): Observable<void> {
    const request =
      expense.installments > 1
        ? this.http.post(`${API_URL}/compras-parceladas`, toPurchaseBody(expense))
        : this.http.post(`${API_URL}/gastos`, toExpenseBody(expense));
    return request.pipe(map(() => undefined));
  }

  loadForEdit(expense: Expense): Observable<NewExpense> {
    const purchaseId = expense.installment?.purchaseId;
    if (purchaseId) {
      return this.http
        .get<ApiResponse<PurchaseDetailDto>>(`${API_URL}/compras-parceladas/${purchaseId}`)
        .pipe(map(({ dados }) => purchaseChanges(dados)));
    }
    return this.http
      .get<ApiResponse<ExpenseDetailDto>>(`${API_URL}/gastos/${expense.id}`)
      .pipe(map(({ dados }) => expenseChanges(dados)));
  }

  update(expense: Expense, changes: NewExpense): Observable<void> {
    return this.updateRequest(expense, changes).pipe(map(() => undefined));
  }

  realize(expense: Expense, today: string): Observable<void> {
    return this.loadForEdit(expense).pipe(
      switchMap((changes) =>
        this.update(expense, { ...changes, realized: true, date: changes.date ?? today }),
      ),
    );
  }

  listByInvoice(invoiceId: string): Observable<{ realized: Expense[]; planned: Expense[] }> {
    const params = new HttpParams().set('faturaId', invoiceId);
    return forkJoin({
      realized: this.listAll('realized', params),
      planned: this.listAll('planned', params),
    });
  }

  listRange(
    range: DateRange,
    filters: readonly ExpenseFilter[],
  ): Observable<{ realized: Expense[]; planned: Expense[] }> {
    const params = withFilters(rangeParams(range), filters);
    return forkJoin({
      realized: this.listAll('realized', params),
      planned: this.listAll('planned', params),
    });
  }

  listRealizedSince(date: string): Observable<Expense[]> {
    const reachedStart = (items: readonly Expense[]) => (items.at(-1)?.date ?? date) < date;

    return this.listAll('realized', new HttpParams(), 0, reachedStart);
  }

  listPlanned(): Observable<Expense[]> {
    return this.listAll('planned', new HttpParams());
  }

  listCategories(): Observable<string[]> {
    return this.http
      .get<ApiResponse<{ categoria: string }[]>>(`${API_URL}/gastos/categorias`)
      .pipe(map(({ dados }) => dados.map(({ categoria }) => categoria)));
  }

  delete(expense: Expense): Observable<void> {
    const url = expense.installment
      ? `${API_URL}/compras-parceladas/${expense.installment.purchaseId}`
      : `${API_URL}/gastos/${expense.id}`;
    return this.http.delete<void>(url);
  }

  listInstallments(purchaseId: string): Observable<InstallmentPart[]> {
    return this.http
      .get<ApiResponse<InstallmentPurchaseDto>>(`${API_URL}/compras-parceladas/${purchaseId}`)
      .pipe(map(({ dados }) => toInstallmentParts(dados)));
  }

  getMonthTotals(periodKey: string): Observable<MonthTotals> {
    const params = rangeParams(monthDates(periodKey)).set('size', MAX_PAGE_SIZE);
    return forkJoin([
      this.http.get<ApiPage<CategoryTotalDto>>(`${API_URL}/gastos/totais/categoria`, { params }),
      this.http.get<ApiPage<PaymentTotalDto>>(`${API_URL}/gastos/totais/metodo-pagamento`, {
        params,
      }),
      this.usage.counts(),
    ]).pipe(
      map(([categories, payments, usage]) =>
        toMonthTotals(categories.dados, payments.dados, usage),
      ),
    );
  }

  getFilteredTotals(
    range: DateRange,
    filters: readonly ExpenseFilter[],
  ): Observable<FilteredTotals> {
    return this.http
      .get<ApiResponse<{ realizado: number; planejado: number }>>(`${API_URL}/gastos/totais`, {
        params: withFilters(rangeParams(range), filters),
      })
      .pipe(map(({ dados }) => ({ realized: dados.realizado, planned: dados.planejado })));
  }

  private updateRequest(expense: Expense, changes: NewExpense): Observable<unknown> {
    const purchaseId = expense.installment?.purchaseId;
    if (purchaseId) {
      return this.http.put(`${API_URL}/compras-parceladas/${purchaseId}`, toPurchaseBody(changes));
    }
    if (changes.installments > 1) {
      return this.http.post(`${API_URL}/compras-parceladas`, {
        ...toPurchaseBody(changes),
        gastoId: expense.id,
      });
    }
    return this.http.put(`${API_URL}/gastos/${expense.id}`, toExpenseBody(changes));
  }

  private listAll(
    kind: ExpenseKind,
    params: HttpParams,
    page = 0,
    enough: (items: readonly Expense[]) => boolean = () => false,
  ): Observable<Expense[]> {
    return this.http
      .get<ApiPage<ExpenseDto>>(LIST_URLS[kind], {
        params: params.set('page', page).set('size', MAX_PAGE_SIZE),
      })
      .pipe(
        map((response) => toPage(response, toExpense)),
        switchMap(({ items, hasNext }) =>
          hasNext && !enough(items)
            ? this.listAll(kind, params, page + 1, enough).pipe(map((next) => [...items, ...next]))
            : of(items),
        ),
      );
  }
}
