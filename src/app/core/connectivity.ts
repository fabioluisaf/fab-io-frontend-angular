import { DOCUMENT } from '@angular/common';
import { DestroyRef, inject, Injectable } from '@angular/core';
import { API_URL, STRETCHING_API_URL } from './api';
import { BrowserStorage } from './browser-storage';
import { DataChanges } from './data-changes';
import { ServerConnection } from './server-connection';

@Injectable({ providedIn: 'root' })
export class Connectivity {
  private readonly window = inject(DOCUMENT).defaultView;
  private readonly dataChanges = inject(DataChanges);
  private readonly storage = inject(BrowserStorage);

  readonly expenses = new ServerConnection({
    window: this.window,
    storage: this.storage,
    storageKey: 'ultima-sincronizacao',
    healthUrl: `${API_URL}/me`,
    onReconnected: () => this.dataChanges.refreshAll(),
  });
  readonly stretching = new ServerConnection({
    window: this.window,
    storage: this.storage,
    storageKey: 'ultima-sincronizacao-alongamentos',
    healthUrl: `${STRETCHING_API_URL}/me`,
  });

  constructor() {
    const connections = [this.expenses, this.stretching];
    const retry = () => connections.forEach((connection) => connection.retryNow());
    this.window?.addEventListener('online', retry);
    this.window?.document.addEventListener('visibilitychange', retry);
    inject(DestroyRef).onDestroy(() => {
      this.window?.removeEventListener('online', retry);
      this.window?.document.removeEventListener('visibilitychange', retry);
      connections.forEach((connection) => connection.stopRetrying());
    });
  }

  forRequest(url: string): ServerConnection {
    return url === STRETCHING_API_URL || url.startsWith(`${STRETCHING_API_URL}/`)
      ? this.stretching
      : this.expenses;
  }
}
