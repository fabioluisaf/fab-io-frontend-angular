import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  output,
  booleanAttribute,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  LucideCar,
  LucideChevronRight,
  LucideDatabase,
  LucideInfo,
  LucideLandmark,
  LucideLayoutGrid,
  LucidePalette,
  LucideShare2,
  LucideUser,
  LucideWalletCards,
} from '@lucide/angular';
import { AccountService } from '../../core/account';
import { WEB_VERSION } from '../../core/app-version';
import { ThemeService } from '../../core/theme';
import { THEME_OPTIONS } from '../appearance-section/appearance-section';
import { SETTINGS_MENUS, SETTINGS_TITLES, SettingsApp, SettingsScreen } from '../settings-options';

@Component({
  selector: 'app-settings-menu',
  imports: [
    LucideCar,
    LucideChevronRight,
    LucideDatabase,
    LucideInfo,
    LucideLandmark,
    LucideLayoutGrid,
    LucidePalette,
    LucideShare2,
    LucideUser,
    LucideWalletCards,
    RouterLink,
  ],
  templateUrl: './settings-menu.html',
  styleUrl: './settings-menu.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SettingsMenu {
  private readonly themes = inject(ThemeService);
  private readonly accounts = inject(AccountService);

  readonly app = input<SettingsApp>('expenses');
  readonly home = input(false, { transform: booleanAttribute });
  readonly current = input<SettingsScreen | null>(null);
  readonly chosen = output<SettingsScreen>();

  protected readonly titles = SETTINGS_TITLES;
  protected readonly menu = computed(() => SETTINGS_MENUS[this.app()]);
  protected readonly details = computed<Partial<Record<SettingsScreen, string>>>(() => ({
    account: this.accounts.user()?.name,
    appearance: THEME_OPTIONS.find(({ value }) => value === this.themes.preference())?.label,
    about: WEB_VERSION,
  }));
}
