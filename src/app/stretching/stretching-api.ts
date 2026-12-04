import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API_URL, ApiResponse } from '../core/api';
import {
  BodyArea,
  Measure,
  Routine,
  RoutineChanges,
  Sides,
  Stretch,
  StretchDetails,
} from './stretch';

type MeasureDto = 'TEMPO' | 'REPETICOES';
type SidesDto = 'COMPLETO' | 'UNILATERAL';

interface StretchDto {
  codigo: string;
  area: string;
  nome: string;
  descricao: string;
  medida: MeasureDto;
  lados: SidesDto;
  meta: number;
  personalizado: boolean;
  imagem: boolean;
}

interface RoutineDto {
  id: string;
  nome: string;
  segundos: number;
  etapas: {
    alongamento: StretchDto;
    medida: MeasureDto;
    meta: number;
    metaPersonalizada: boolean;
  }[];
}

export const STRETCHING_URL = `${API_URL}/alongamentos`;

const MEASURES: Readonly<Record<MeasureDto, Measure>> = { TEMPO: 'time', REPETICOES: 'reps' };
const MEASURE_DTOS: Readonly<Record<Measure, MeasureDto>> = { time: 'TEMPO', reps: 'REPETICOES' };
const SIDES: Readonly<Record<SidesDto, Sides>> = { COMPLETO: 'both', UNILATERAL: 'each' };

export function stretchImageUrl(code: string): string {
  return `${STRETCHING_URL}/catalogo/${encodeURIComponent(code)}/imagem`;
}

function toStretch(dto: StretchDto): Stretch {
  return {
    code: dto.codigo,
    area: dto.area,
    name: dto.nome,
    description: dto.descricao,
    measure: MEASURES[dto.medida],
    sides: SIDES[dto.lados],
    target: dto.meta,
    customized: dto.personalizado,
    imageUrl: dto.imagem ? stretchImageUrl(dto.codigo) : null,
  };
}

function toRoutine(dto: RoutineDto): Routine {
  return {
    id: dto.id,
    name: dto.nome,
    seconds: dto.segundos,
    steps: dto.etapas.map((etapa) => ({
      stretch: toStretch(etapa.alongamento),
      measure: MEASURES[etapa.medida],
      target: etapa.meta,
      customTarget: etapa.metaPersonalizada,
    })),
  };
}

function toStretchBody(details: StretchDetails) {
  return {
    nome: details.name,
    descricao: details.description,
    medida: MEASURE_DTOS[details.measure],
    lados: details.sides === 'each' ? 'UNILATERAL' : 'COMPLETO',
    meta: details.target,
  };
}

function toRoutineBody({ name, items }: RoutineChanges) {
  return {
    nome: name,
    itens: items.map(({ code, goal }) => ({
      alongamento: code,
      meta: goal?.target ?? null,
      medida: goal ? MEASURE_DTOS[goal.measure] : null,
    })),
  };
}

@Injectable({ providedIn: 'root' })
export class StretchingApi {
  private readonly http = inject(HttpClient);

  version(): Observable<string | null> {
    return this.http
      .get<ApiResponse<unknown>>(`${STRETCHING_URL}/me`)
      .pipe(map(({ versao }) => versao ?? null));
  }

  areas(): Observable<BodyArea[]> {
    return this.http
      .get<ApiResponse<{ codigo: string; nome: string }[]>>(`${STRETCHING_URL}/catalogo/areas`)
      .pipe(map(({ dados }) => dados.map(({ codigo, nome }) => ({ code: codigo, name: nome }))));
  }

  catalog(): Observable<Stretch[]> {
    return this.http
      .get<ApiResponse<StretchDto[]>>(`${STRETCHING_URL}/catalogo`)
      .pipe(map(({ dados }) => dados.map(toStretch)));
  }

  customize(code: string, details: StretchDetails): Observable<Stretch> {
    return this.http
      .put<ApiResponse<StretchDto>>(`${STRETCHING_URL}/catalogo/${code}`, toStretchBody(details))
      .pipe(map(({ dados }) => toStretch(dados)));
  }

  restore(code: string): Observable<Stretch> {
    return this.http
      .delete<ApiResponse<StretchDto>>(`${STRETCHING_URL}/catalogo/${code}/personalizacao`)
      .pipe(map(({ dados }) => toStretch(dados)));
  }

  routines(): Observable<Routine[]> {
    return this.http
      .get<ApiResponse<RoutineDto[]>>(`${STRETCHING_URL}/rotinas`)
      .pipe(map(({ dados }) => dados.map(toRoutine)));
  }

  createRoutine(changes: RoutineChanges): Observable<Routine> {
    return this.http
      .post<ApiResponse<RoutineDto>>(`${STRETCHING_URL}/rotinas`, toRoutineBody(changes))
      .pipe(map(({ dados }) => toRoutine(dados)));
  }

  updateRoutine(id: string, changes: RoutineChanges): Observable<Routine> {
    return this.http
      .put<ApiResponse<RoutineDto>>(`${STRETCHING_URL}/rotinas/${id}`, toRoutineBody(changes))
      .pipe(map(({ dados }) => toRoutine(dados)));
  }

  deleteRoutine(id: string): Observable<void> {
    return this.http.delete<void>(`${STRETCHING_URL}/rotinas/${id}`);
  }

  image(url: string): Observable<Blob> {
    return this.http.get(url, { responseType: 'blob' });
  }
}
