import { effect, Signal, untracked } from '@angular/core';

export function onChange<T>(source: Signal<T>, react: (value: T) => void): void {
  let seen = untracked(source);
  effect(() => {
    const value = source();
    if (value !== seen) {
      seen = value;
      untracked(() => react(value));
    }
  });
}
