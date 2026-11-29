import { DOCUMENT } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  effect,
  inject,
  input,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { LucideCheck, LucideCopy, LucideTrash2, LucideUserPlus } from '@lucide/angular';
import { tap } from 'rxjs';
import { Account, AccountPermission, AccountService } from '../../core/account';
import { ConfirmDialog } from '../../shared/confirm-dialog/confirm-dialog';
import { Share, SharePermission, SharingApi } from '../sharing-api';
import { uniqueId } from '../../shared/unique-id';
import { textValue } from '../../shared/input-value';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const COPIED_FEEDBACK_MS = 2000;

@Component({
  selector: 'app-account-section',
  imports: [ConfirmDialog, LucideCheck, LucideCopy, LucideTrash2, LucideUserPlus],
  templateUrl: './account-section.html',
  styleUrl: './account-section.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AccountSection {
  protected readonly textValue = textValue;
  protected readonly accounts = inject(AccountService);
  private readonly sharingApi = inject(SharingApi);
  private readonly destroyRef = inject(DestroyRef);
  private readonly clipboard = inject(DOCUMENT).defaultView?.navigator.clipboard;
  private readonly confirmDialog = viewChild.required(ConfirmDialog);
  private copiedTimer: ReturnType<typeof setTimeout> | undefined;

  readonly active = input(false);

  protected readonly id = uniqueId('conta');
  protected readonly permissionOptions: { value: SharePermission; label: string }[] = [
    { value: 'LEITURA', label: 'Só ver' },
    { value: 'EDICAO', label: 'Ver e editar' },
  ];

  protected readonly copied = signal(false);
  protected readonly shares = signal<Share[]>([]);
  protected readonly sharesState = signal<'loading' | 'ready' | 'failed'>('loading');
  protected readonly newUserId = signal('');
  protected readonly newPermission = signal<SharePermission>('LEITURA');
  protected readonly saving = signal(false);
  protected readonly formError = signal<string | null>(null);
  protected readonly updateError = signal<string | null>(null);

  constructor() {
    this.destroyRef.onDestroy(() => clearTimeout(this.copiedTimer));
    effect(() => {
      if (this.active()) {
        untracked(() => this.refresh());
      }
    });
  }

  private refresh(): void {
    this.accounts
      .load()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ error: () => undefined });
    this.sharesState.set('loading');
    this.sharingApi
      .list()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (shares) => {
          this.shares.set(shares);
          this.sharesState.set('ready');
        },
        error: () => this.sharesState.set('failed'),
      });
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

  protected share(event: Event): void {
    event.preventDefault();
    const userId = this.newUserId().trim();
    if (!UUID_PATTERN.test(userId)) {
      this.formError.set('Cole o ID completo que a pessoa copiou nas configurações dela.');
      return;
    }
    if (userId === this.accounts.user()?.id) {
      this.formError.set('Esse é o seu próprio ID.');
      return;
    }
    this.saving.set(true);
    this.formError.set(null);
    this.sharingApi
      .share(userId, this.newPermission())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (share) => {
          this.upsert(share);
          this.newUserId.set('');
          this.saving.set(false);
        },
        error: (error: unknown) => {
          this.formError.set(shareErrorMessage(error));
          this.saving.set(false);
        },
      });
  }

  protected changePermission(share: Share, permission: SharePermission): void {
    if (share.permission === permission) {
      return;
    }
    this.updateError.set(null);
    this.sharingApi
      .share(share.userId, permission)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updated) => this.upsert(updated),
        error: () => this.updateError.set('Não foi possível alterar a permissão. Tente de novo.'),
      });
  }

  protected confirmRemoval(share: Share): void {
    this.confirmDialog().open({
      title: 'Parar de compartilhar?',
      message: `${share.name} deixa de ver os seus gastos.`,
      confirmLabel: 'Parar de compartilhar',
      runningLabel: 'Removendo…',
      errorMessage: 'Não foi possível remover. Tente de novo.',
      tone: 'danger',
      run: () =>
        this.sharingApi
          .remove(share.userId)
          .pipe(
            tap(() =>
              this.shares.update((shares) => shares.filter((item) => item.userId !== share.userId)),
            ),
          ),
    });
  }

  private upsert(share: Share): void {
    this.shares.update((shares) => {
      const others = shares.filter((item) => item.userId !== share.userId);
      return [...others, share].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
    });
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

function shareErrorMessage(error: unknown): string {
  if (error instanceof HttpErrorResponse && error.status === 404) {
    return 'Nenhuma pessoa com esse ID. Ela precisa abrir o app uma vez antes.';
  }
  return 'Não foi possível compartilhar. Tente de novo.';
}
