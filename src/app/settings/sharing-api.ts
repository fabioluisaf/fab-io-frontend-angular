import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { AccountPermission } from '../core/account';
import { API_URL, ApiResponse } from '../core/api';

export type SharePermission = Exclude<AccountPermission, 'DONO'>;

export interface Share {
  userId: string;
  name: string;
  permission: SharePermission;
}

interface ShareDto {
  usuarioId: string;
  nome: string;
  permissao: SharePermission;
}

@Injectable({ providedIn: 'root' })
export class SharingApi {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_URL}/compartilhamentos`;

  list(): Observable<Share[]> {
    return this.http
      .get<ApiResponse<ShareDto[]>>(this.url)
      .pipe(map((response) => response.dados.map(toShare)));
  }

  share(userId: string, permission: SharePermission): Observable<Share> {
    return this.http
      .put<ApiResponse<ShareDto>>(`${this.url}/${userId}`, { permissao: permission })
      .pipe(map((response) => toShare(response.dados)));
  }

  remove(userId: string): Observable<void> {
    return this.http.delete<void>(`${this.url}/${userId}`);
  }
}

function toShare(dto: ShareDto): Share {
  return { userId: dto.usuarioId, name: dto.nome, permission: dto.permissao };
}
