import { signal } from '@angular/core';
import { BrowserStorage } from './browser-storage';

const RETRY_INTERVAL_MS = 20_000;
const RETRY_TIMEOUT_MS = 5_000;

export interface ServerConnectionOptions {
  readonly window: Window | null;
  readonly storage: BrowserStorage;
  readonly storageKey: string;
  readonly healthUrl: string;
  readonly onReconnected?: () => void;
}

export class ServerConnection {
  private readonly offlineState = signal(false);
  private readonly lastSyncState = signal<Date | null>(null);
  private retryTimer: ReturnType<typeof setInterval> | undefined;

  readonly offline = this.offlineState.asReadonly();
  readonly lastSync = this.lastSyncState.asReadonly();

  constructor(private readonly options: ServerConnectionOptions) {
    this.lastSyncState.set(this.readLastSync());
  }

  markOnline(): void {
    const now = new Date();
    this.lastSyncState.set(now);
    this.options.storage.set(this.options.storageKey, now.toISOString());
    if (this.offlineState()) {
      this.offlineState.set(false);
      this.stopRetrying();
      this.options.onReconnected?.();
    }
  }

  markOffline(): void {
    if (this.offlineState()) {
      return;
    }
    this.offlineState.set(true);
    this.retryTimer = setInterval(() => this.retryNow(), RETRY_INTERVAL_MS);
  }

  retryNow(): void {
    const { window, healthUrl } = this.options;
    if (!this.offlineState() || window?.document.visibilityState === 'hidden') {
      return;
    }
    window
      ?.fetch(healthUrl, { cache: 'no-store', signal: AbortSignal.timeout(RETRY_TIMEOUT_MS) })
      .then((response) => {
        if (response.ok) {
          this.markOnline();
        }
      })
      .catch(() => undefined);
  }

  stopRetrying(): void {
    clearInterval(this.retryTimer);
    this.retryTimer = undefined;
  }

  private readLastSync(): Date | null {
    const stored = this.options.storage.get(this.options.storageKey);
    const date = stored ? new Date(stored) : null;
    return date && !Number.isNaN(date.getTime()) ? date : null;
  }
}
