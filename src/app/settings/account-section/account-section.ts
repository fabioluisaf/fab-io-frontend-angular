import { DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { LucideCheck, LucideCopy } from '@lucide/angular';
import { Account, AccountPermission, AccountService } from '../../core/account';
import { uniqueId } from '../../shared/unique-id';

const COPIED_FEEDBACK_MS = 2000;

@Component({
  selector: 'app-account-section',
  imports: [LucideCheck, LucideCopy],
  templateUrl: './account-section.html',
  styleUrl: './account-section.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AccountSection {
  protected readonly accounts = inject(AccountService);
  private readonly clipboard = inject(DOCUMENT).defaultView?.navigator.clipboard;
  private copiedTimer: ReturnType<typeof setTimeout> | undefined;

  protected readonly id = uniqueId('conta');
  protected readonly copied = signal(false);

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.copiedTimer));
    this.accounts
      .load()
      .pipe(takeUntilDestroyed())
      .subscribe({ error: () => undefined });
  }

  protected copyId(userId: string): void {
    this.clipboard?.writeText(userId).then(
      () => {
        this.copied.set(true);
        clearTimeout(this.copiedTimer);
        this.copiedTimer = setTimeout(() => this.copied.set(false), COPIED_FEEDBACK_MS);
      },
      () => undefined,
    );
  }

  protected permissionLabel(account: Account): string {
    return labelFor(account.permission);
  }
}

function labelFor(permission: AccountPermission): string {
  switch (permission) {
    case 'DONO':
      return 'Você';
    case 'EDICAO':
      return 'Ver e editar';
    case 'LEITURA':
      return 'Só ver';
  }
}
