import { HttpClient, HttpContext, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API_URL, ApiResponse } from '../core/api';
import { OFFLINE_KEY } from '../core/api-interceptor';
import {
  NewRecurring,
  PendingDate,
  Recurring,
  RecurringSuggestion,
  ResolvedOccurrence,
} from './recurring';
import {
  PendingDto,
  RecurringDto,
  ResolvedDto,
  SuggestionDto,
  toPendingDate,
  toRecurring,
  toRecurringBody,
  toResolvedOccurrence,
  toSuggestion,
} from './recurring-dto';

const URL = `${API_URL}/recorrentes`;

@Injectable({ providedIn: 'root' })
export class RecurringApi {
  private readonly http = inject(HttpClient);

  list(): Observable<Recurring[]> {
    return this.http
      .get<ApiResponse<RecurringDto[]>>(URL)
      .pipe(map(({ dados }) => dados.map(toRecurring)));
  }

  listPending(from: string, to: string, offlineKey?: string): Observable<PendingDate[]> {
    return this.http
      .get<ApiResponse<PendingDto[]>>(`${URL}/pendentes`, {
        params: new HttpParams().set('inicio', from).set('fim', to),
        context: offlineKey
          ? new HttpContext().set(OFFLINE_KEY, `${URL}/pendentes?offline=${offlineKey}`)
          : undefined,
      })
      .pipe(map(({ dados }) => dados.map(toPendingDate)));
  }

  create(recurring: NewRecurring): Observable<void> {
    return this.http.post(URL, toRecurringBody(recurring)).pipe(map(() => undefined));
  }

  createFromGroup(
    recurring: readonly NewRecurring[],
    groupToDeleteId: string | null,
  ): Observable<void> {
    return this.http
      .post(`${URL}/lote`, {
        recorrentes: recurring.map(toRecurringBody),
        grupoParaExcluirId: groupToDeleteId,
      })
      .pipe(map(() => undefined));
  }

  update(id: string, recurring: NewRecurring): Observable<void> {
    return this.http.put(`${URL}/${id}`, toRecurringBody(recurring)).pipe(map(() => undefined));
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${URL}/${id}`);
  }

  listSuggestions(): Observable<RecurringSuggestion[]> {
    return this.http
      .get<ApiResponse<SuggestionDto[]>>(`${URL}/sugestoes`)
      .pipe(map(({ dados }) => dados.map(toSuggestion)));
  }

  listResolved(id: string): Observable<ResolvedOccurrence[]> {
    return this.http
      .get<ApiResponse<ResolvedDto[]>>(`${URL}/${id}/ocorrencias`)
      .pipe(map(({ dados }) => dados.map(toResolvedOccurrence)));
  }

  launch(id: string, date: string, amount: number, expenseDate: string): Observable<void> {
    return this.http
      .post(`${this.occurrence(id, date)}/lancamento`, { valor: amount, data: expenseDate })
      .pipe(map(() => undefined));
  }

  link(id: string, date: string, expenseId: string): Observable<void> {
    return this.http.put<void>(`${this.occurrence(id, date)}/vinculo`, { gastoId: expenseId });
  }

  skip(id: string, date: string): Observable<void> {
    return this.http.put<void>(`${this.occurrence(id, date)}/pulo`, null);
  }

  undoSkip(id: string, date: string): Observable<void> {
    return this.http.delete<void>(`${this.occurrence(id, date)}/pulo`);
  }

  private occurrence(id: string, date: string): string {
    return `${URL}/${id}/ocorrencias/${date}`;
  }
}
