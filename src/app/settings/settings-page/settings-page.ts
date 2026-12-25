import { DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  viewChild,
} from '@angular/core';
import { Router } from '@angular/router';
import { AccountService } from '../../core/account';
import { FuelingStore } from '../../fueling/fueling-store';
import { ConfirmDialog } from '../../shared/confirm-dialog/confirm-dialog';
import { discardConfirmation } from '../discard-confirmation';
import { SettingsMenu } from '../settings-menu/settings-menu';
import {
  SettingsApp,
  SETTINGS_TITLES,
  settingsScreenOf,
  SettingsScreen,
  settingsUrl,
} from '../settings-options';
import { ScreenScroller, SettingsScreens } from '../settings-screens/settings-screens';

@Component({
  selector: 'app-settings-page',
  imports: [ConfirmDialog, SettingsMenu, SettingsScreens],
  templateUrl: './settings-page.html',
  styleUrl: './settings-page.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SettingsPage {
  private readonly router = inject(Router);
  private readonly view = inject(DOCUMENT).defaultView;
  private readonly content = viewChild.required<ElementRef<HTMLElement>>('content');
  private readonly screens = viewChild.required(SettingsScreens);
  private readonly confirmDialog = viewChild.required(ConfirmDialog);
  private readonly accounts = inject(AccountService);
  private readonly fueling = inject(FuelingStore);

  readonly tela = input.required<string>();
  readonly app = input('expenses', {
    transform: (app: SettingsApp | undefined): SettingsApp => app ?? 'expenses',
  });

  protected readonly titles = SETTINGS_TITLES;
  protected readonly screen = computed(() => settingsScreenOf(this.tela(), this.app()));
  protected readonly apiVersion = computed(() =>
    this.app() === 'fueling' ? this.fueling.apiVersion() : this.accounts.apiVersion(),
  );
  protected readonly scroller: ScreenScroller = {
    scrollTop: () => this.view?.scrollY ?? 0,
    scrollTo: (top) => this.view?.scrollTo({ top, behavior: 'instant' }),
    focus: () => this.content().nativeElement.focus({ preventScroll: true }),
  };

  canLeave(url: string): boolean {
    const screens = this.screens();
    if (!screens.dirty()) {
      return true;
    }
    this.confirmDiscard(() => {
      screens.discard();
      void this.router.navigateByUrl(url);
    });
    return false;
  }

  protected choose(screen: SettingsScreen): void {
    if (screen === this.screen() && this.screens().depth() > 1) {
      this.screens().back();
      return;
    }
    void this.router.navigateByUrl(settingsUrl(screen, this.app()));
  }

  protected confirmDiscard(discard: () => void): void {
    this.confirmDialog().open(discardConfirmation(discard));
  }
}
