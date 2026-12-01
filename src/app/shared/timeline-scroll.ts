import { DOCUMENT } from '@angular/common';
import { DestroyRef, inject } from '@angular/core';

const SCROLL_CLASS = 'timeline-scroll';

export function useTimelineScroll(): void {
  const root = inject(DOCUMENT).documentElement;
  root.classList.add(SCROLL_CLASS);
  inject(DestroyRef).onDestroy(() => root.classList.remove(SCROLL_CLASS));
}
