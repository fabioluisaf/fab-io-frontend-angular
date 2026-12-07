import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ControlBar } from '../control-bar/control-bar';
import { AccountService } from '../core/account';
import { CreationSheet } from '../creation/creation-sheet/creation-sheet';
import { PlanningAttention } from '../planning/planning-attention';
import { SettingsSheet } from '../settings/settings-sheet/settings-sheet';

@Component({
  selector: 'app-expenses-shell',
  imports: [RouterOutlet, ControlBar, CreationSheet, SettingsSheet],
  templateUrl: './expenses-shell.html',
  styleUrl: './expenses-shell.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ExpensesShell {
  protected readonly accounts = inject(AccountService);
  protected readonly attention = inject(PlanningAttention);
}
