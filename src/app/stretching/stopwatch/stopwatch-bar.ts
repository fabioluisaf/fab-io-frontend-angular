import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { LucidePause, LucidePlay, LucideRotateCcw } from '@lucide/angular';
import { Stopwatch } from './stopwatch';

@Component({
  selector: 'app-stopwatch-bar',
  imports: [LucidePause, LucidePlay, LucideRotateCcw],
  templateUrl: './stopwatch-bar.html',
  styleUrl: './stopwatch-bar.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StopwatchBar {
  protected readonly stopwatch = inject(Stopwatch);
}
