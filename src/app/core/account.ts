import { DOCUMENT } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { map, Observable, tap } from 'rxjs';
import { ActiveAccount } from './active-account';
import { API_URL, ApiResponse } from './api';

export type AccountPermission = 'DONO' | 'EDICAO' | 'LEITURA';

export interface Account {
  id: string;
  name: string;
  permission: AccountPermission;
}

export interface CurrentUser {
  id: string;
  name: string;
  accounts: Account[];
}

interface CurrentUserDto {
  id: string;
  nome: string;
  contas: { id: string; nome: string; permissao: AccountPermission }[];
}

const STORAGE_KEY = 'usuario';

@Injectable({ providedIn: 'root' })
export class AccountService {
  private readonly http = inject(HttpClient);
  private readonly window = inject(DOCUMENT).defaultView;
  private readonly activeAccount = inject(ActiveAccount);
  private readonly userState = signal<CurrentUser | null>(this.readStoredUser());
  private readonly apiVersionState = signal<string | null>(null);

  readonly user = this.userState.asReadonly();
  readonly apiVersion = this.apiVersionState.asReadonly();
  readonly active = computed(() => {
    const user = this.userState();
    if (!user) {
      return null;
    }
    const selected = this.activeAccount.id();
    return user.accounts.find((account) => account.id === selected) ?? user.accounts[0] ?? null;
  });
  readonly viewingShared = computed(() => {
    const account = this.active();
    return account !== null && account.permission !== 'DONO';
  });
  readonly canEdit = computed(() => this.active()?.permission !== 'LEITURA');

  load(): Observable<CurrentUser> {
    return this.http.get<ApiResponse<CurrentUserDto>>(`${API_URL}/me`).pipe(
      tap((response) => this.apiVersionState.set(response.versao ?? null)),
      map((response) => toCurrentUser(response.dados)),
      tap((user) => {
        this.userState.set(user);
        this.storeUser(user);
        const selected = this.activeAccount.id();
        if (selected && !user.accounts.some((account) => account.id === selected)) {
          this.select(user.id);
        }
      }),
    );
  }

  select(accountId: string): void {
    const user = this.userState();
    const next = user && accountId === user.id ? null : accountId;
    if (next === this.activeAccount.id()) {
      return;
    }
    this.activeAccount.set(next);
    this.window?.location.reload();
  }

  private storeUser(user: CurrentUser): void {
    try {
      this.window?.localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
    } catch {
      return;
    }
  }

  private readStoredUser(): CurrentUser | null {
    try {
      const stored = this.window?.localStorage.getItem(STORAGE_KEY);
      return stored ? (JSON.parse(stored) as CurrentUser) : null;
    } catch {
      return null;
    }
  }
}

function toCurrentUser(dto: CurrentUserDto): CurrentUser {
  return {
    id: dto.id,
    name: dto.nome,
    accounts: dto.contas.map((conta) => ({
      id: conta.id,
      name: conta.nome,
      permission: conta.permissao,
    })),
  };
}
