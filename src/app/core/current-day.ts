import { DOCUMENT } from '@angular/common';
import { DestroyRef, inject, Injectable, signal } from '@angular/core';
import { todayIsoDate } from '../shared/iso-date';

const CHECK_INTERVAL_MS = 30_000;

@Injectable({ providedIn: 'root' })
export class CurrentDay {
  private readonly current = signal(todayIsoDate());

  readonly date = this.current.asReadonly();

  constructor() {
    const document = inject(DOCUMENT);
    const update = () => this.current.set(todayIsoDate());
    const timer = setInterval(update, CHECK_INTERVAL_MS);
    document.addEventListener('visibilitychange', update);
    inject(DestroyRef).onDestroy(() => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', update);
    });
  }
}
