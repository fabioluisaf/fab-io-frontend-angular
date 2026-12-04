import { DOCUMENT } from '@angular/common';
import { afterNextRender, computed, inject, Injectable, Injector, signal } from '@angular/core';
import { NavigationEnd, NavigationStart, Router } from '@angular/router';

export type StretchingTab = 'routines' | 'catalog';

export const TAB_ROOTS: Readonly<Record<StretchingTab, string>> = {
  routines: '/alongamentos/rotinas',
  catalog: '/alongamentos/catalogo',
};

export function tabOf(url: string): StretchingTab | null {
  const path = url.split(/[?#]/)[0];
  const tab = (Object.keys(TAB_ROOTS) as StretchingTab[]).find(
    (key) => path === TAB_ROOTS[key] || path.startsWith(`${TAB_ROOTS[key]}/`),
  );
  return tab ?? null;
}

@Injectable({ providedIn: 'root' })
export class StretchingTabs {
  private readonly router = inject(Router);
  private readonly injector = inject(Injector);
  private readonly view = inject(DOCUMENT).defaultView;
  private readonly scrolls = new Map<string, number>();
  private readonly lastUrls = signal<Readonly<Record<StretchingTab, string>>>(TAB_ROOTS);
  private readonly currentUrl = signal(this.router.url);

  readonly current = computed(() => tabOf(this.currentUrl()));

  constructor() {
    this.router.events.subscribe((event) => {
      if (event instanceof NavigationStart) {
        this.remember(this.router.url);
      } else if (event instanceof NavigationEnd) {
        this.arrive(event.urlAfterRedirects);
      }
    });
    this.arrive(this.router.url);
  }

  link(tab: StretchingTab): string {
    return this.current() === tab ? TAB_ROOTS[tab] : this.lastUrls()[tab];
  }

  private remember(url: string): void {
    if (tabOf(url) && this.view) {
      this.scrolls.set(url, this.view.scrollY);
    }
  }

  private arrive(url: string): void {
    this.currentUrl.set(url);
    const tab = tabOf(url);
    if (!tab) {
      return;
    }
    this.lastUrls.update((urls) => ({ ...urls, [tab]: url }));
    const top = this.scrolls.get(url) ?? 0;
    afterNextRender(() => this.view?.scrollTo({ top, behavior: 'instant' }), {
      injector: this.injector,
    });
  }
}
