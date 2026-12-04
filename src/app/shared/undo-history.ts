import { computed, Signal, signal, WritableSignal } from '@angular/core';

export class UndoHistory<T> {
  private readonly past = signal<readonly T[]>([]);
  private readonly future = signal<readonly T[]>([]);
  private readonly current: WritableSignal<T>;
  private readonly initial: T;

  readonly present: Signal<T>;
  readonly canUndo = computed(() => this.past().length > 0);
  readonly canRedo = computed(() => this.future().length > 0);
  readonly changed = computed(() => this.current() !== this.initial);

  constructor(initial: T) {
    this.initial = initial;
    this.current = signal(initial);
    this.present = this.current.asReadonly();
  }

  push(next: T): void {
    if (next === this.current()) {
      return;
    }
    this.past.update((past) => [...past, this.current()]);
    this.future.set([]);
    this.current.set(next);
  }

  undo(): void {
    const past = this.past();
    if (past.length === 0) {
      return;
    }
    this.future.update((future) => [this.current(), ...future]);
    this.current.set(past[past.length - 1]);
    this.past.set(past.slice(0, -1));
  }

  redo(): void {
    const [next, ...rest] = this.future();
    if (next === undefined) {
      return;
    }
    this.past.update((past) => [...past, this.current()]);
    this.current.set(next);
    this.future.set(rest);
  }
}
