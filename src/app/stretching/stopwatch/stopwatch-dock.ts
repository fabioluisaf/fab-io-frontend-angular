import { Injectable, signal } from '@angular/core';

export type DockState = 'none' | 'docked' | 'released';

@Injectable({ providedIn: 'root' })
export class StopwatchDock {
  readonly state = signal<DockState>('none');

  dock(): void {
    this.state.set('docked');
  }

  release(): void {
    this.state.set('released');
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        if (this.state() === 'released') {
          this.state.set('none');
        }
      }),
    );
  }
}
