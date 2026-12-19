import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { ControlBarState } from '../../control-bar/control-bar-state';
import { BottomSheet, CloseReason } from '../../shared/bottom-sheet/bottom-sheet';
import { ConfirmDialog } from '../../shared/confirm-dialog/confirm-dialog';
import { discardConfirmation } from '../discard-confirmation';
import { SettingsApp } from '../settings-options';
import { SettingsScreens } from '../settings-screens/settings-screens';

@Component({
  selector: 'app-settings-sheet',
  imports: [BottomSheet, ConfirmDialog, SettingsScreens],
  templateUrl: './settings-sheet.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SettingsSheet {
  private readonly controlBar = inject(ControlBarState);
  private readonly sheet = viewChild.required(BottomSheet);
  private readonly screens = viewChild.required(SettingsScreens);
  private readonly confirmDialog = viewChild.required(ConfirmDialog);
  private readonly openState = signal(false);

  readonly app = input<SettingsApp>('expenses');
  readonly apiVersion = input<string | null>(null);
  readonly isOpen = this.openState.asReadonly();

  protected readonly closeGuard = (reason: CloseReason): boolean => {
    const screens = this.screens();
    if (reason === 'escape' && screens.depth() > 0) {
      screens.back();
      return false;
    }
    if (!screens.dirty()) {
      return true;
    }
    this.confirmDiscard(() => {
      screens.discard();
      this.sheet().close();
    });
    return false;
  };

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      if (this.openState()) {
        this.controlBar.show();
      }
    });
  }

  open(): void {
    this.screens().reset();
    this.openState.set(true);
    this.sheet().open();
    this.controlBar.hide();
  }

  protected confirmDiscard(discard: () => void): void {
    this.confirmDialog().open(discardConfirmation(discard));
  }

  protected onClosed(): void {
    this.openState.set(false);
    this.screens().discard();
    this.controlBar.show();
  }
}
