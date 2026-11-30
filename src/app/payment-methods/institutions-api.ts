import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API_URL, ApiPage } from '../core/api';
import { Institution, InstitutionDto, toInstitution } from './institution';

export const MAX_ICON_BYTES = 1024 * 1024;

export interface NewInstitution {
  name: string;
  color: string | null;
  icon: File | null;
}

@Injectable({ providedIn: 'root' })
export class InstitutionsApi {
  private readonly http = inject(HttpClient);

  list(): Observable<Institution[]> {
    return this.http
      .get<ApiPage<InstitutionDto>>(`${API_URL}/instituicoes-financeiras`)
      .pipe(map(({ dados }) => dados.map(toInstitution)));
  }

  create(institution: NewInstitution): Observable<void> {
    return this.http
      .post(`${API_URL}/instituicoes-financeiras`, toBody(institution))
      .pipe(map(() => undefined));
  }

  update(institution: Institution, changes: NewInstitution): Observable<void> {
    return this.http
      .put(`${API_URL}/instituicoes-financeiras/${institution.id}`, toBody(changes))
      .pipe(map(() => undefined));
  }

  delete(institution: Institution): Observable<void> {
    return this.http.delete<void>(`${API_URL}/instituicoes-financeiras/${institution.id}`);
  }
}

function toBody({ name, color, icon }: NewInstitution): FormData {
  const body = new FormData();
  body.append('nome', name);
  if (color) {
    body.append('cor', color);
  }
  if (icon) {
    body.append('icone', icon);
  }
  return body;
}
