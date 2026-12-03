import { HttpClient, HttpContext, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API_URL, ApiResponse, fromBrazilianDate } from '../core/api';
import { OFFLINE_KEY } from '../core/api-interceptor';
import { InstitutionDto, toInstitution } from '../payment-methods/institution';
import { PaymentType } from '../payment-methods/payment-type';
import {
  Frequency,
  NewRecurring,
  PendingDate,
  Recurring,
  RecurringSuggestion,
  ResolvedOccurrence,
  Weekday,
} from './recurring';

interface RecurringDto {
  id: string;
  nome: string;
  valor: number;
  valorEstimado: boolean;
  categoria: string;
  metodoPagamentoId: string;
  metodoPagamento: { tipo: PaymentType; instituicaoFinanceira: InstitutionDto };
  descricao: string | null;
  frequencia: Frequency;
  intervalo: number;
  diasSemana: Weekday[];
  inicio: string;
  fim: string | null;
  lancamentoAutomatico: boolean;
  proximaData: string | null;
  pendentes: number;
  aumento: { valorAnterior: number; valorAtual: number; data: string } | null;
  grupoPlanejamento: string | null;
}

interface SuggestionDto {
  nome: string;
  valor: number;
  valorEstimado: boolean;
  categoria: string;
  metodoPagamentoId: string;
  frequencia: Frequency;
  proximaData: string;
  vezes: number;
}

export interface PendingDto {
  recorrenteId: string;
  data: string;
  lancamentoAutomatico: boolean;
}

interface ResolvedDto {
  data: string;
  gastoId: string | null;
  valor: number | null;
  automatica: boolean;
}

const URL = `${API_URL}/recorrentes`;

function requiredDate(date: string): string {
  return fromBrazilianDate(date) ?? '';
}

export function toPendingDate(dto: PendingDto): PendingDate {
  return {
    recurringId: dto.recorrenteId,
    date: requiredDate(dto.data),
    automatic: dto.lancamentoAutomatico,
  };
}

function toRecurring(dto: RecurringDto): Recurring {
  return {
    id: dto.id,
    name: dto.nome,
    amount: dto.valor,
    estimated: dto.valorEstimado,
    category: dto.categoria,
    paymentMethodId: dto.metodoPagamentoId,
    paymentType: dto.metodoPagamento.tipo,
    institution: toInstitution(dto.metodoPagamento.instituicaoFinanceira),
    description: dto.descricao,
    frequency: dto.frequencia,
    interval: dto.intervalo,
    weekdays: dto.diasSemana,
    start: requiredDate(dto.inicio),
    end: fromBrazilianDate(dto.fim),
    automatic: dto.lancamentoAutomatico,
    nextDate: fromBrazilianDate(dto.proximaData),
    pending: dto.pendentes,
    increase: dto.aumento && {
      previous: dto.aumento.valorAnterior,
      current: dto.aumento.valorAtual,
      date: requiredDate(dto.aumento.data),
    },
    group: dto.grupoPlanejamento,
  };
}

function toBody(recurring: NewRecurring) {
  return {
    nome: recurring.name,
    valor: recurring.amount,
    valorEstimado: recurring.estimated,
    categoria: recurring.category,
    metodoPagamentoId: recurring.paymentMethodId,
    descricao: recurring.description,
    frequencia: recurring.frequency,
    intervalo: recurring.interval,
    diasSemana: recurring.weekdays,
    inicio: recurring.start,
    fim: recurring.end,
    lancamentoAutomatico: recurring.automatic,
    grupoPlanejamento: recurring.group,
  };
}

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
    return this.http.post(URL, toBody(recurring)).pipe(map(() => undefined));
  }

  createFromGroup(
    recurring: readonly NewRecurring[],
    groupToDeleteId: string | null,
  ): Observable<void> {
    return this.http
      .post(`${URL}/lote`, {
        recorrentes: recurring.map(toBody),
        grupoParaExcluirId: groupToDeleteId,
      })
      .pipe(map(() => undefined));
  }

  update(id: string, recurring: NewRecurring): Observable<void> {
    return this.http.put(`${URL}/${id}`, toBody(recurring)).pipe(map(() => undefined));
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${URL}/${id}`);
  }

  listSuggestions(): Observable<RecurringSuggestion[]> {
    return this.http.get<ApiResponse<SuggestionDto[]>>(`${URL}/sugestoes`).pipe(
      map(({ dados }) =>
        dados.map((dto) => ({
          name: dto.nome,
          amount: dto.valor,
          estimated: dto.valorEstimado,
          category: dto.categoria,
          paymentMethodId: dto.metodoPagamentoId,
          frequency: dto.frequencia,
          nextDate: requiredDate(dto.proximaData),
          times: dto.vezes,
        })),
      ),
    );
  }

  listResolved(id: string): Observable<ResolvedOccurrence[]> {
    return this.http.get<ApiResponse<ResolvedDto[]>>(`${URL}/${id}/ocorrencias`).pipe(
      map(({ dados }) =>
        dados.map((dto) => ({
          date: requiredDate(dto.data),
          expenseId: dto.gastoId,
          amount: dto.valor,
          automatic: dto.automatica,
        })),
      ),
    );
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
