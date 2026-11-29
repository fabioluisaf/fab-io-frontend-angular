import { inject, Signal, signal } from '@angular/core';
import { BrowserStorage } from './browser-storage';

export interface StoredChoice<T extends string> {
  readonly value: Signal<T>;
  set(choice: T): void;
}

export function storedChoice<T extends string>(
  key: string,
  choices: readonly T[],
  fallback: T,
): StoredChoice<T> {
  const storage = inject(BrowserStorage);
  const stored = storage.get(key);
  const state = signal<T>(choices.find((choice) => choice === stored) ?? fallback);

  return {
    value: state.asReadonly(),
    set(choice: T): void {
      state.set(choice);
      storage.set(key, choice === fallback ? null : choice);
    },
  };
}
