import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ControlBar } from '../control-bar/control-bar';
import { AccountService } from '../core/account';
import { storedChoice } from '../core/stored-choice';
import { CreationSheet } from '../creation/creation-sheet/creation-sheet';
import { PlanningAttention } from '../planning/planning-attention';
import { SettingsSheet } from '../settings/settings-sheet/settings-sheet';
import { mediaMatches } from '../shared/media-matches';
import { WIDE_SCREEN_QUERY } from '../shared/wide-screen';
import { SideNavigation } from '../side-navigation/side-navigation';

type MenuState = 'collapsed' | 'expanded';

@Component({
  selector: 'app-expenses-shell',
  imports: [RouterOutlet, ControlBar, CreationSheet, SettingsSheet, SideNavigation],
  templateUrl: './expenses-shell.html',
  styleUrl: './expenses-shell.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.menu-expanded]': 'menuExpanded()' },
})
export class ExpensesShell {
  protected readonly accounts = inject(AccountService);
  protected readonly attention = inject(PlanningAttention);
  protected readonly wide = mediaMatches(WIDE_SCREEN_QUERY);
  private readonly menu = storedChoice<MenuState>(
    'menu-lateral',
    ['collapsed', 'expanded'],
    'collapsed',
  );
  protected readonly menuExpanded = computed(() => this.menu.value() === 'expanded');

  protected changeMenu(expanded: boolean): void {
    this.menu.set(expanded ? 'expanded' : 'collapsed');
  }
}
