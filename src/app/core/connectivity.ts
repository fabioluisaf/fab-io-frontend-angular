import { DOCUMENT } from '@angular/common';
import { DestroyRef, inject, Injectable } from '@angular/core';
import { API_URL, FUELING_API_URL, STRETCHING_API_URL } from './api';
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
  readonly fueling = new ServerConnection({
    window: this.window,
    storage: this.storage,
    storageKey: 'ultima-sincronizacao-abastecimentos',
    healthUrl: `${FUELING_API_URL}/carros`,
  });

  constructor() {
    const connections = [this.expenses, this.stretching, this.fueling];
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
    if (isUnder(url, STRETCHING_API_URL)) {
      return this.stretching;
    }
    return isUnder(url, FUELING_API_URL) ? this.fueling : this.expenses;
  }

  forPage(path: string): ServerConnection {
    if (isUnder(path, '/alongamentos')) {
      return this.stretching;
    }
    return isUnder(path, '/abastecimentos') ? this.fueling : this.expenses;
  }
}

function isUnder(url: string, root: string): boolean {
  return url === root || url.startsWith(`${root}/`) || url.startsWith(`${root}?`);
}
