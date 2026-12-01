import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { LucideChartColumn, LucideClock } from '@lucide/angular';
import {
  SegmentedSelector,
  SelectorOption,
} from '../../shared/segmented-selector/segmented-selector';
import { ForecastPanel } from '../forecast-panel/forecast-panel';
import { useTimelineScroll } from '../../shared/timeline-scroll';
import { PlannedPanel } from '../planned-panel/planned-panel';
import { PlanningAttention } from '../planning-attention';

type PlanningView = 'planned' | 'forecast';

@Component({
  selector: 'app-planning-page',
  imports: [ForecastPanel, LucideChartColumn, LucideClock, PlannedPanel, SegmentedSelector],
  templateUrl: './planning-page.html',
  styleUrl: './planning-page.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PlanningPage {
  private readonly attention = inject(PlanningAttention);

  protected readonly view = signal<PlanningView>('planned');
  protected readonly views = computed<SelectorOption<PlanningView>[]>(() => [
    { value: 'planned', label: 'Planejados', count: this.attention.total() },
    { value: 'forecast', label: 'Previsão' },
  ]);

  constructor() {
    useTimelineScroll();
  }
}
