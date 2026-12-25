import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ControlBar } from '../control-bar/control-bar';
import { AccountService } from '../core/account';
import { CreationSheet } from '../creation/creation-sheet/creation-sheet';
import { PlanningAttention } from '../planning/planning-attention';
import { SettingsSheet } from '../settings/settings-sheet/settings-sheet';
import { mediaMatches } from '../shared/media-matches';
import { WIDE_SCREEN_QUERY } from '../shared/wide-screen';
import { sideMenu } from '../side-navigation/side-menu';
import { SideNavigation } from '../side-navigation/side-navigation';
import { expensesSections } from './expenses-sections';

@Component({
  selector: 'app-expenses-shell',
  imports: [RouterOutlet, ControlBar, CreationSheet, SettingsSheet, SideNavigation],
  templateUrl: './expenses-shell.html',
  styleUrl: '../side-navigation/side-navigation-layout.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.menu-expanded]': 'menu.expanded()' },
})
export class ExpensesShell {
  protected readonly accounts = inject(AccountService);
  protected readonly attention = inject(PlanningAttention);
  protected readonly wide = mediaMatches(WIDE_SCREEN_QUERY);
  protected readonly menu = sideMenu();
  protected readonly sections = expensesSections();
}
