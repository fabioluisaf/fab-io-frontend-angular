import { formatDate } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, LOCALE_ID } from '@angular/core';
import { Router } from '@angular/router';
import { LucideCloudOff, LucideUsers } from '@lucide/angular';
import { AccountService } from '../../core/account';
import { Connectivity } from '../../core/connectivity';

@Component({
  selector: 'app-status-banner',
  imports: [LucideCloudOff, LucideUsers],
  templateUrl: './status-banner.html',
  styleUrl: './status-banner.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StatusBanner {
  private readonly connectivity = inject(Connectivity);
  private readonly router = inject(Router);
  protected readonly accounts = inject(AccountService);
  private readonly locale = inject(LOCALE_ID);

  protected readonly connection = computed(() => {
    const url = this.router.lastSuccessfulNavigation()?.finalUrl?.toString() ?? '';
    return url.startsWith('/alongamentos')
      ? this.connectivity.stretching
      : this.connectivity.expenses;
  });

  protected readonly lastSyncText = computed(() => {
    const lastSync = this.connection().lastSync();
    if (!lastSync) {
      return 'Nenhum dado salvo neste aparelho ainda.';
    }
    return `Mostrando os dados de ${describeMoment(lastSync, new Date(), this.locale)}.`;
  });

  protected backToOwnAccount(): void {
    const user = this.accounts.user();
    if (user) {
      this.accounts.select(user.id);
    }
  }
}

export function describeMoment(moment: Date, now: Date, locale: string): string {
  const time = formatDate(moment, 'HH:mm', locale);
  const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();
  if (sameDay(moment, now)) {
    return `hoje às ${time}`;
  }
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (sameDay(moment, yesterday)) {
    return `ontem às ${time}`;
  }
  const format = moment.getFullYear() === now.getFullYear() ? 'dd/MM' : 'dd/MM/yyyy';
  return `${formatDate(moment, format, locale)} às ${time}`;
}
