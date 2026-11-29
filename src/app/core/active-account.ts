import { inject, Injectable, signal } from '@angular/core';
import { BrowserStorage } from './browser-storage';

const STORAGE_KEY = 'conta-ativa';

@Injectable({ providedIn: 'root' })
export class ActiveAccount {
  private readonly storage = inject(BrowserStorage);
  private readonly state = signal<string | null>(this.storage.get(STORAGE_KEY) || null);

  readonly id = this.state.asReadonly();

  set(id: string | null): void {
    this.state.set(id);
    this.storage.set(STORAGE_KEY, id);
  }
}
