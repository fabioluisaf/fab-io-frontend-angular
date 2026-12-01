import { ChangeDetectionStrategy, Component, signal } from '@angular/core';

export type DateRowPosition = 'single' | 'first' | 'last';

@Component({
  selector: 'app-date-row',
  template: '<div class="row"><ng-content /></div>',
  styleUrl: './date-row.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DateRow {
  private readonly fieldIds = signal<readonly string[]>([]);
  private readonly lastOpenedState = signal<string | null>(null);

  readonly lastOpened = this.lastOpenedState.asReadonly();

  register(id: string): void {
    this.fieldIds.update((ids) => [...ids, id]);
  }

  unregister(id: string): void {
    this.fieldIds.update((ids) => ids.filter((current) => current !== id));
  }

  markOpened(id: string): void {
    this.lastOpenedState.set(id);
  }

  positionOf(id: string): DateRowPosition {
    const ids = this.fieldIds();
    if (ids.length < 2) {
      return 'single';
    }
    return ids[0] === id ? 'first' : 'last';
  }
}
