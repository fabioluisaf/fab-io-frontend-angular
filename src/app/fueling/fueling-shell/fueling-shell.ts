import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { LucideFuel, LucideHouse, LucideSettings } from '@lucide/angular';
import { SETTINGS_ROOTS, settingsSubsections } from '../../settings/settings-options';
import { SettingsSheet } from '../../settings/settings-sheet/settings-sheet';
import { mediaMatches } from '../../shared/media-matches';
import { WIDE_SCREEN_QUERY } from '../../shared/wide-screen';
import { NavigationSection } from '../../side-navigation/navigation-section';
import { sideMenu } from '../../side-navigation/side-menu';
import { SideNavigation } from '../../side-navigation/side-navigation';
import { FillEditor } from '../fill-editor';
import { FillSheet } from '../fill-sheet/fill-sheet';
import { FuelingControlBar } from '../fueling-control-bar/fueling-control-bar';
import { FuelingStore } from '../fueling-store';

@Component({
  selector: 'app-fueling-shell',
  imports: [FillSheet, FuelingControlBar, RouterOutlet, SettingsSheet, SideNavigation],
  templateUrl: './fueling-shell.html',
  styleUrl: '../../side-navigation/side-navigation-layout.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.menu-expanded]': 'menu.expanded()' },
})
export class FuelingShell {
  protected readonly editor = inject(FillEditor);
  protected readonly store = inject(FuelingStore);
  protected readonly wide = mediaMatches(WIDE_SCREEN_QUERY);
  protected readonly menu = sideMenu();

  protected readonly sections: readonly NavigationSection[] = [
    {
      id: 'fills',
      label: 'Abastecimentos',
      icon: LucideFuel,
      path: '/abastecimentos',
      exact: true,
    },
    {
      id: 'settings',
      label: 'Configurações',
      icon: LucideSettings,
      path: SETTINGS_ROOTS.fueling,
      bottom: true,
      subsections: settingsSubsections('fueling'),
    },
    {
      id: 'home',
      label: 'Voltar ao Fab.io',
      icon: LucideHouse,
      path: '/',
      exact: true,
      bottom: true,
    },
  ];
}
