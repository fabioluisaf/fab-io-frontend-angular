import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class CatalogFilterState {
  readonly search = signal('');
  readonly area = signal<string | null>(null);
}
