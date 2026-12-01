import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ControlBar } from './control-bar/control-bar';
import { AccountService } from './core/account';
import { Connectivity } from './core/connectivity';
import { CreationSheet } from './creation/creation-sheet/creation-sheet';
import { PlanningAttention } from './planning/planning-attention';
import { SettingsSheet } from './settings/settings-sheet/settings-sheet';
import { StatusBanner } from './shared/status-banner/status-banner';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, ControlBar, CreationSheet, SettingsSheet, StatusBanner],
  template: `
    <app-status-banner />
    <main class="content">
      <router-outlet />
    </main>
    <app-control-bar
      [pendingCount]="attention.total()"
      [createOpen]="creation.isOpen()"
      [createDisabled]="createDisabled()"
      [settingsOpen]="settings.isOpen()"
      (createRequested)="creation.open()"
      (settingsRequested)="settings.open()"
    />
    <app-creation-sheet #creation />
    <app-settings-sheet #settings />
  `,
  styles: `
    :host {
      display: block;
      padding-block-start: var(--safe-area-top);
    }

    .content {
      padding-block-end: var(--control-bar-clearance);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  private readonly accounts = inject(AccountService);
  private readonly connectivity = inject(Connectivity);
  protected readonly attention = inject(PlanningAttention);

  protected readonly createDisabled = computed(
    () => !this.accounts.canEdit() || this.connectivity.offline(),
  );
}
