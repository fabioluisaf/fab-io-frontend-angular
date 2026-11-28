import { DOCUMENT } from '@angular/common';
import { inject, Injectable, signal } from '@angular/core';

const STORAGE_KEY = 'conta-ativa';

@Injectable({ providedIn: 'root' })
export class ActiveAccount {
  private readonly storage = inject(DOCUMENT).defaultView?.localStorage;
  private readonly state = signal<string | null>(this.read());

  readonly id = this.state.asReadonly();

  set(id: string | null): void {
    this.state.set(id);
    try {
      if (id) {
        this.storage?.setItem(STORAGE_KEY, id);
      } else {
        this.storage?.removeItem(STORAGE_KEY);
      }
    } catch {
      return;
    }
  }

  private read(): string | null {
    try {
      return this.storage?.getItem(STORAGE_KEY) || null;
    } catch {
      return null;
    }
  }
}
