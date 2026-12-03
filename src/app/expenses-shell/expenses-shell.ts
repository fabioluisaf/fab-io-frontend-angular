import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { LucideChevronLeft } from '@lucide/angular';
import { ControlBar } from '../control-bar/control-bar';
import { AccountService } from '../core/account';
import { Connectivity } from '../core/connectivity';
import { CreationSheet } from '../creation/creation-sheet/creation-sheet';
import { PlanningAttention } from '../planning/planning-attention';
import { SettingsSheet } from '../settings/settings-sheet/settings-sheet';

@Component({
  selector: 'app-expenses-shell',
  imports: [RouterLink, RouterOutlet, LucideChevronLeft, ControlBar, CreationSheet, SettingsSheet],
  templateUrl: './expenses-shell.html',
  styleUrl: './expenses-shell.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ExpensesShell {
  protected readonly accounts = inject(AccountService);
  private readonly connectivity = inject(Connectivity);
  protected readonly attention = inject(PlanningAttention);

  protected readonly createDisabled = computed(
    () => !this.accounts.canEdit() || this.connectivity.offline(),
  );
}
