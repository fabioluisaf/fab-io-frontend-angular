import { Injectable, signal } from '@angular/core';
import { Fill } from './fueling';

export interface FillRequest {
  fill: Fill | null;
}

@Injectable({ providedIn: 'root' })
export class FillEditor {
  private readonly pending = signal<FillRequest | null>(null);

  readonly request = this.pending.asReadonly();

  create(): void {
    this.pending.set({ fill: null });
  }

  edit(fill: Fill): void {
    this.pending.set({ fill });
  }

  consume(): void {
    this.pending.set(null);
  }
}
