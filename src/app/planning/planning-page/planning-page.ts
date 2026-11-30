import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { LucideChartColumn, LucideRepeat } from '@lucide/angular';
import { RecurringPanel } from '../../recurring/recurring-panel/recurring-panel';
import {
  SegmentedSelector,
  SelectorOption,
} from '../../shared/segmented-selector/segmented-selector';
import { ForecastPanel } from '../forecast-panel/forecast-panel';

type PlanningView = 'recurring' | 'forecast';

@Component({
  selector: 'app-planning-page',
  imports: [ForecastPanel, LucideChartColumn, LucideRepeat, RecurringPanel, SegmentedSelector],
  templateUrl: './planning-page.html',
  styleUrl: './planning-page.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PlanningPage {
  protected readonly view = signal<PlanningView>('recurring');
  protected readonly views: SelectorOption<PlanningView>[] = [
    { value: 'recurring', label: 'Recorrentes' },
    { value: 'forecast', label: 'Previsão' },
  ];
}
