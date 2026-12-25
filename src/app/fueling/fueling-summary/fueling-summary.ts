import { CurrencyPipe, DatePipe, DecimalPipe, PercentPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { EthanolInfo } from '../ethanol-info/ethanol-info';
import { FuelingSummary as Summary, RECENT_FILLS } from '../fueling-insights';

@Component({
  selector: 'app-fueling-summary',
  imports: [EthanolInfo, CurrencyPipe, DatePipe, DecimalPipe, PercentPipe],
  templateUrl: './fueling-summary.html',
  styleUrl: './fueling-summary.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FuelingSummary {
  readonly summary = input.required<Summary>();
  readonly tankLiters = input.required<number>();

  protected readonly recentFills = RECENT_FILLS;
  protected readonly consumptionGap = computed(() => {
    const { recentKmPerLiter, periodKmPerLiter } = this.summary();

    return recentKmPerLiter === null || periodKmPerLiter === null
      ? null
      : recentKmPerLiter - periodKmPerLiter;
  });
}
