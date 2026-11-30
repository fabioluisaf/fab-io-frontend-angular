import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API_URL, ApiResponse, fromBrazilianDate } from '../core/api';
import { Frequency } from '../recurring/recurring';

export interface ForecastPlannedItem {
  name: string;
  description: string | null;
  date: string | null;
  amount: number;
}

export interface ForecastItem extends ForecastPlannedItem {
  date: string;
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
  plannedItems: ForecastPlannedItem[];
}

interface ForecastDto {
  periodo: string;
  realizado: number;
  parcelas: number;
  planejado: number;
  recorrente: number;
  total: number;
  estimado: boolean;
  planejados: {
    nome: string;
    descricao: string | null;
    data: string | null;
    valor: number;
  }[];
  recorrentes: {
    nome: string;
    descricao: string | null;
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
            plannedItems: dto.planejados.map((item) => ({
              name: item.nome,
              description: item.descricao,
              date: fromBrazilianDate(item.data),
              amount: item.valor,
            })),
            items: dto.recorrentes.map((item) => ({
              name: item.nome,
              description: item.descricao,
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
