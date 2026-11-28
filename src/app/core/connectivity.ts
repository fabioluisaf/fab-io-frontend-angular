import { DOCUMENT } from '@angular/common';
import { DestroyRef, inject, Injectable, signal } from '@angular/core';
import { API_URL } from './api';
import { DataChanges } from './data-changes';

const STORAGE_KEY = 'ultima-sincronizacao';
const RETRY_INTERVAL_MS = 20_000;

@Injectable({ providedIn: 'root' })
export class Connectivity {
  private readonly window = inject(DOCUMENT).defaultView;
  private readonly dataChanges = inject(DataChanges);
  private readonly offlineState = signal(false);
  private readonly lastSyncState = signal<Date | null>(this.readLastSync());
  private retryTimer: ReturnType<typeof setInterval> | undefined;

  readonly offline = this.offlineState.asReadonly();
  readonly lastSync = this.lastSyncState.asReadonly();

  constructor() {
    const retry = () => this.retryNow();
    this.window?.addEventListener('online', retry);
    this.window?.document.addEventListener('visibilitychange', retry);
    inject(DestroyRef).onDestroy(() => {
      this.window?.removeEventListener('online', retry);
      this.window?.document.removeEventListener('visibilitychange', retry);
      this.stopRetrying();
    });
  }

  markOnline(): void {
    const now = new Date();
    this.lastSyncState.set(now);
    this.storeLastSync(now);
    if (this.offlineState()) {
      this.offlineState.set(false);
      this.stopRetrying();
      this.dataChanges.refreshAll();
    }
  }

  markOffline(): void {
    if (this.offlineState()) {
      return;
    }
    this.offlineState.set(true);
    this.retryTimer = setInterval(() => this.retryNow(), RETRY_INTERVAL_MS);
  }

  private retryNow(): void {
    if (!this.offlineState() || this.window?.document.visibilityState === 'hidden') {
      return;
    }
    this.window
      ?.fetch(`${API_URL}/me`, { cache: 'no-store' })
      .then((response) => {
        if (response.ok) {
          this.markOnline();
        }
      })
      .catch(() => undefined);
  }

  private stopRetrying(): void {
    clearInterval(this.retryTimer);
    this.retryTimer = undefined;
  }

  private storeLastSync(date: Date): void {
    try {
      this.window?.localStorage.setItem(STORAGE_KEY, date.toISOString());
    } catch {
      return;
    }
  }

  private readLastSync(): Date | null {
    try {
      const stored = this.window?.localStorage.getItem(STORAGE_KEY);
      const date = stored ? new Date(stored) : null;
      return date && !Number.isNaN(date.getTime()) ? date : null;
    } catch {
      return null;
    }
  }
}
