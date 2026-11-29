import { DOCUMENT } from '@angular/common';
import { DestroyRef, inject, Signal, signal } from '@angular/core';

export function mediaMatches(query: string): Signal<boolean> {
  const media = inject(DOCUMENT).defaultView?.matchMedia?.(query);
  const matches = signal(media?.matches ?? false);
  const update = (event: MediaQueryListEvent) => matches.set(event.matches);
  media?.addEventListener?.('change', update);
  inject(DestroyRef).onDestroy(() => media?.removeEventListener?.('change', update));
  return matches.asReadonly();
}
