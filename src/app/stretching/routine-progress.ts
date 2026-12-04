import { inject, Injectable, signal } from '@angular/core';
import { BrowserStorage } from '../core/browser-storage';

const STORAGE_KEY = 'alongamentos-feitos';

type DoneByRoutine = Readonly<Record<string, readonly number[]>>;

@Injectable({ providedIn: 'root' })
export class RoutineProgress {
  private readonly storage = inject(BrowserStorage);
  private readonly state = signal<DoneByRoutine>(this.read());

  done(routineId: string): readonly number[] {
    return this.state()[routineId] ?? [];
  }

  toggle(routineId: string, index: number): void {
    const done = this.done(routineId);
    this.save(
      routineId,
      done.includes(index) ? done.filter((item) => item !== index) : [...done, index],
    );
  }

  removed(routineId: string, index: number): void {
    this.save(
      routineId,
      this.done(routineId)
        .filter((item) => item !== index)
        .map((item) => (item > index ? item - 1 : item)),
    );
  }

  reordered(routineId: string, origins: readonly number[]): void {
    const done = this.done(routineId);
    this.save(
      routineId,
      origins.flatMap((origin, index) => (done.includes(origin) ? [index] : [])),
    );
  }

  clear(routineId: string): void {
    this.save(routineId, []);
  }

  private save(routineId: string, done: readonly number[]): void {
    const { [routineId]: _previous, ...others } = this.state();
    const next = done.length > 0 ? { ...others, [routineId]: done } : others;
    this.state.set(next);
    this.storage.set(STORAGE_KEY, Object.keys(next).length > 0 ? JSON.stringify(next) : null);
  }

  private read(): DoneByRoutine {
    try {
      const parsed: unknown = JSON.parse(this.storage.get(STORAGE_KEY) ?? '{}');
      return isDoneByRoutine(parsed) ? parsed : {};
    } catch {
      return {};
    }
  }
}

function isDoneByRoutine(value: unknown): value is DoneByRoutine {
  return (
    typeof value === 'object' &&
    value !== null &&
    Object.values(value).every(
      (done) => Array.isArray(done) && done.every((item) => Number.isInteger(item)),
    )
  );
}
