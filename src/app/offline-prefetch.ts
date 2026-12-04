import { inject, Injectable } from '@angular/core';
import { catchError, EMPTY, merge, mergeMap, Observable, switchMap } from 'rxjs';
import { EXPENSE_PAGE_SIZE, ExpensesApi } from './expenses/expenses-api';
import { currentPeriodKey } from './expenses/timeline';
import { openInvoiceOf } from './invoices/invoice';
import { pendingRange } from './invoices/invoice-occurrences';
import { InvoicesApi } from './invoices/invoices-api';
import { isCreditCard, PaymentMethod } from './payment-methods/payment-method';
import { PaymentMethodsApi } from './payment-methods/payment-methods-api';
import { PlannedGroupsApi } from './planned-groups/planned-groups-api';
import { FORECAST_MONTHS, ForecastApi } from './planning/forecast-api';
import { listLatePending, listUpcomingPending } from './planning/planning-attention';
import { RecurringApi } from './recurring/recurring-api';
import { routineImageUrls } from './stretching/stretch';
import { StretchingApi } from './stretching/stretching-api';
import { todayIsoDate } from './shared/iso-date';

const PARALLEL_MONTHS = 3;
const PARALLEL_IMAGES = 4;

@Injectable({ providedIn: 'root' })
export class OfflinePrefetch {
  private readonly expensesApi = inject(ExpensesApi);
  private readonly forecastApi = inject(ForecastApi);
  private readonly groupsApi = inject(PlannedGroupsApi);
  private readonly invoicesApi = inject(InvoicesApi);
  private readonly paymentMethodsApi = inject(PaymentMethodsApi);
  private readonly recurringApi = inject(RecurringApi);
  private readonly stretchingApi = inject(StretchingApi);

  run(): void {
    merge(
      ...[
        ...this.latestExpenses(),
        this.openInvoices(),
        ...this.planning(),
        ...this.stretching(),
      ].map(ignoreFailure),
    ).subscribe();
  }

  private latestExpenses(): Observable<unknown>[] {
    return [
      this.expensesApi.list('realized', 0, EXPENSE_PAGE_SIZE),
      this.expensesApi.listPeriods('realized'),
      this.expensesApi.listPeriods('planned'),
      this.expensesApi.getMonthTotals(currentPeriodKey()),
    ];
  }

  private openInvoices(): Observable<unknown> {
    const today = todayIsoDate();
    return this.paymentMethodsApi
      .list()
      .pipe(
        switchMap((methods) =>
          merge(
            ...methods
              .filter(isCreditCard)
              .map((card) => ignoreFailure(this.openInvoice(card, today))),
          ),
        ),
      );
  }

  private openInvoice(card: PaymentMethod, today: string): Observable<unknown> {
    return this.invoicesApi.list(card.id).pipe(
      switchMap((invoices) => {
        const invoice = openInvoiceOf(card, invoices, today);
        const range = invoice && pendingRange(card, [invoice]);
        return merge(
          invoice?.id ? this.expensesApi.listByInvoice(invoice.id) : EMPTY,
          range ? this.recurringApi.listPending(range.from, range.to) : EMPTY,
        );
      }),
    );
  }

  private planning(): Observable<unknown>[] {
    const today = todayIsoDate();
    const forecastMonths = this.forecastApi
      .load(FORECAST_MONTHS)
      .pipe(
        switchMap((months) =>
          merge(...months.map(({ month }) => this.forecastApi.loadMonth(month)), PARALLEL_MONTHS),
        ),
      );

    return [
      this.expensesApi.listPlanned(),
      this.groupsApi.list(),
      this.recurringApi.list(),
      this.recurringApi.listSuggestions(),
      listLatePending(this.recurringApi, today),
      listUpcomingPending(this.recurringApi, today),
      forecastMonths,
    ];
  }

  private stretching(): Observable<unknown>[] {
    const routinesWithImages = this.stretchingApi
      .routines()
      .pipe(
        switchMap((routines) =>
          merge(
            ...routineImageUrls(routines).map((url) =>
              ignoreFailure(this.stretchingApi.image(url)),
            ),
            PARALLEL_IMAGES,
          ),
        ),
      );

    return [
      this.stretchingApi.version(),
      this.stretchingApi.areas(),
      this.stretchingApi.catalog(),
      routinesWithImages,
    ];
  }
}

function ignoreFailure(request: Observable<unknown>): Observable<unknown> {
  return request.pipe(
    mergeMap(() => EMPTY),
    catchError(() => EMPTY),
  );
}
