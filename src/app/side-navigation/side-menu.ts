import { computed, Signal } from '@angular/core';
import { storedChoice } from '../core/stored-choice';

type MenuState = 'collapsed' | 'expanded';

export interface SideMenu {
  readonly expanded: Signal<boolean>;
  change(expanded: boolean): void;
}

export function sideMenu(): SideMenu {
  const menu = storedChoice<MenuState>('menu-lateral', ['collapsed', 'expanded'], 'collapsed');

  return {
    expanded: computed(() => menu.value() === 'expanded'),
    change: (expanded) => menu.set(expanded ? 'expanded' : 'collapsed'),
  };
}
