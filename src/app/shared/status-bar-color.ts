import { DOCUMENT } from '@angular/common';
import { DestroyRef, effect, inject } from '@angular/core';

const STATUS_BAR_VARIABLE = '--color-status-bar';
const TINTED_ATTRIBUTE = 'data-status-bar-tinted';

export function statusBarColor(color: () => string | null): void {
  const document = inject(DOCUMENT);
  const root = document.documentElement;
  const band = document.querySelector<HTMLElement>('.status-bar-band');
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  const originalMeta = meta?.content ?? '';

  const reset = () => {
    root.style.removeProperty(STATUS_BAR_VARIABLE);
    root.removeAttribute(TINTED_ATTRIBUTE);
    if (meta) {
      meta.content = originalMeta;
    }
  };

  effect(() => {
    const value = color();
    if (value === null) {
      reset();
      return;
    }
    root.style.setProperty(STATUS_BAR_VARIABLE, value);
    root.setAttribute(TINTED_ATTRIBUTE, '');
    if (meta) {
      meta.content = (band && getComputedStyle(band).backgroundColor) || originalMeta;
    }
  });

  inject(DestroyRef).onDestroy(reset);
}
