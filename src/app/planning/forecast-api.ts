import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API_URL, ApiResponse, fromBrazilianDate } from '../core/api';
import { Frequency } from '../recurring/recurring';

export interface ForecastItem {
  name: string;
  date: string;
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
    data: string;
    valor: number;
    valorEstimado: boolean;
    frequencia: Frequency;
  }[];
}

@Injectable({ providedIn: 'root' })
export class ForecastApi {
  private readonly http = inject(HttpClient);

  load(months: number): Observable<ForecastMonth[]> {
    return this.http
      .get<ApiResponse<ForecastDto[]>>(`${API_URL}/previsao`, {
        params: new HttpParams().set('meses', months),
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
              date: fromBrazilianDate(item.data) ?? '',
              amount: item.valor,
              estimated: item.valorEstimado,
              frequency: item.frequencia,
            })),
          })),
        ),
      );
  }
}
