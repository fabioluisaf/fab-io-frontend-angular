import { inject, Injectable, signal } from '@angular/core';
import { BrowserStorage } from '../core/browser-storage';

export type PlannedView = 'date' | 'recurring' | 'once';

export const PLANNED_VIEW_LABELS: Readonly<Record<PlannedView, string>> = {
  date: 'Por data',
  recurring: 'Recorrentes',
  once: 'Uma vez',
};

const VIEW_KEY = 'visao-dos-planejados';
const PREVIOUS_GROUP_VIEW = 'group';

function parseView(text: string | null): PlannedView {
  if (text === 'recurring' || text === PREVIOUS_GROUP_VIEW) {
    return 'recurring';
  }
  return text === 'once' ? 'once' : 'date';
}

@Injectable({ providedIn: 'root' })
export class PlannedViewChoice {
  private readonly storage = inject(BrowserStorage);
  private readonly state = signal(parseView(this.storage.get(VIEW_KEY)));

  readonly view = this.state.asReadonly();

  change(view: PlannedView): void {
    this.state.set(view);
    this.storage.set(VIEW_KEY, view);
  }
}
