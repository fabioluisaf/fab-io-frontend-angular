import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { ApiResponse } from '../core/api';
import { BodyArea, Routine, RoutineChanges, Stretch, StretchDetails } from './stretch';
import {
  BodyAreaDto,
  RoutineDto,
  StretchDto,
  toBodyArea,
  toRoutine,
  toRoutineBody,
  toStretch,
  toStretchBody,
} from './stretching-dto';
import { routineUrl, STRETCHING_URL, stretchUrl } from './stretching-urls';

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
      .get<ApiResponse<BodyAreaDto[]>>(`${STRETCHING_URL}/catalogo/areas`)
      .pipe(map(({ dados }) => dados.map(toBodyArea)));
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

  setStretchPhoto(code: string, photo: Blob): Observable<Stretch> {
    const form = new FormData();
    form.append('arquivo', photo, 'foto.jpg');
    return this.http
      .put<ApiResponse<StretchDto>>(`${stretchUrl(code)}/foto`, form)
      .pipe(map(({ dados }) => toStretch(dados)));
  }

  removeStretchPhoto(code: string): Observable<Stretch> {
    return this.http
      .delete<ApiResponse<StretchDto>>(`${stretchUrl(code)}/foto`)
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

  setCoverPhoto(id: string, photo: Blob): Observable<Routine> {
    const form = new FormData();
    form.append('arquivo', photo, 'capa.jpg');
    return this.http
      .put<ApiResponse<RoutineDto>>(`${routineUrl(id)}/capa`, form)
      .pipe(map(({ dados }) => toRoutine(dados)));
  }

  setCoverIcon(id: string, icon: string): Observable<Routine> {
    return this.http
      .put<ApiResponse<RoutineDto>>(`${routineUrl(id)}/icone`, { icone: icon })
      .pipe(map(({ dados }) => toRoutine(dados)));
  }

  removeCover(id: string): Observable<Routine> {
    return this.http
      .delete<ApiResponse<RoutineDto>>(`${routineUrl(id)}/capa`)
      .pipe(map(({ dados }) => toRoutine(dados)));
  }

  deleteRoutine(id: string): Observable<void> {
    return this.http.delete<void>(`${STRETCHING_URL}/rotinas/${id}`);
  }

  image(url: string): Observable<Blob> {
    return this.http.get(url, { responseType: 'blob' });
  }
}
