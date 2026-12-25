import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  LucideChevronRight,
  LucideFuel,
  LucidePersonStanding,
  LucideReceiptText,
} from '@lucide/angular';
import { AccountService } from '../../core/account';
import { PlanningAttention } from '../../planning/planning-attention';
import { mediaMatches } from '../../shared/media-matches';
import { WIDE_SCREEN_QUERY } from '../../shared/wide-screen';

@Component({
  selector: 'app-home-page',
  imports: [RouterLink, LucideChevronRight, LucideFuel, LucidePersonStanding, LucideReceiptText],
  templateUrl: './home-page.html',
  styleUrl: './home-page.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomePage {
  private readonly accounts = inject(AccountService);
  protected readonly attention = inject(PlanningAttention);

  private readonly wide = mediaMatches(WIDE_SCREEN_QUERY);

  protected readonly expensesPath = computed(() =>
    this.wide() ? '/gastos/calendario' : '/gastos',
  );
  protected readonly firstName = computed(() => this.accounts.user()?.name.split(' ')[0] ?? null);
}
