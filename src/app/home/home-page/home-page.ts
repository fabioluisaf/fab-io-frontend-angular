import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideChevronRight, LucidePersonStanding, LucideReceiptText } from '@lucide/angular';
import { AccountService } from '../../core/account';
import { PlanningAttention } from '../../planning/planning-attention';

@Component({
  selector: 'app-home-page',
  imports: [RouterLink, LucideChevronRight, LucidePersonStanding, LucideReceiptText],
  templateUrl: './home-page.html',
  styleUrl: './home-page.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomePage {
  private readonly accounts = inject(AccountService);
  protected readonly attention = inject(PlanningAttention);

  protected readonly firstName = computed(() => this.accounts.user()?.name.split(' ')[0] ?? null);
}
