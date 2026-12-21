import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API_URL, ApiResponse } from '../core/api';
import { Expense } from '../expenses/expense';
import { ExpenseDto, toExpense } from '../expenses/expense-dto';
import { Frequency, PendingDate } from '../recurring/recurring';
import { PendingDto, toPendingDate } from '../recurring/recurring-dto';

export const FORECAST_MONTHS = 12;

export interface ForecastItem {
  name: string;
  amount: number;
  estimated: boolean;
  frequency: Frequency;
}

export interface ForecastMonth {
  month: string;
  realized: number;
  installments: number;
  planned: number;
  recurring: number;
  total: number;
  estimated: boolean;
  items: ForecastItem[];
}

export interface ForecastMonthDetails {
  expenses: Expense[];
  pending: PendingDate[];
}

interface ForecastDto {
  periodo: string;
  realizado: number;
  parcelas: number;
  planejado: number;
  recorrente: number;
  total: number;
  estimado: boolean;
  recorrentes: {
    nome: string;
    valor: number;
    valorEstimado: boolean;
    frequencia: Frequency;
  }[];
}

@Injectable({ providedIn: 'root' })
export class ForecastApi {
  private readonly http = inject(HttpClient);

  load(months: number, start: string | null = null): Observable<ForecastMonth[]> {
    const params = new HttpParams().set('meses', months);
    return this.http
      .get<ApiResponse<ForecastDto[]>>(`${API_URL}/previsao`, {
        params: start ? params.set('inicio', start) : params,
      })
      .pipe(
        map(({ dados }) =>
          dados.map((dto) => ({
            month: dto.periodo,
            realized: dto.realizado,
            installments: dto.parcelas,
            planned: dto.planejado,
            recurring: dto.recorrente,
            total: dto.total,
            estimated: dto.estimado,
            items: dto.recorrentes.map((item) => ({
              name: item.nome,
              amount: item.valor,
              estimated: item.valorEstimado,
              frequency: item.frequencia,
            })),
          })),
        ),
      );
  }

  loadMonth(month: string): Observable<ForecastMonthDetails> {
    return this.http
      .get<ApiResponse<{ gastos: ExpenseDto[]; recorrentes: PendingDto[] }>>(
        `${API_URL}/previsao/${month}`,
      )
      .pipe(
        map(({ dados }) => ({
          expenses: dados.gastos.map(toExpense),
          pending: dados.recorrentes.map(toPendingDate),
        })),
      );
  }
}
