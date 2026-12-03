import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { LucidePause, LucidePlay, LucideRotateCcw } from '@lucide/angular';
import { ControlBarState } from '../../control-bar/control-bar-state';
import { Stopwatch } from './stopwatch';

@Component({
  selector: 'app-stopwatch-bar',
  imports: [LucidePause, LucidePlay, LucideRotateCcw],
  templateUrl: './stopwatch-bar.html',
  styleUrl: './stopwatch-bar.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.hidden]': 'controlBar.hidden()',
    '[attr.inert]': 'controlBar.hidden() ? "" : null',
  },
})
export class StopwatchBar {
  protected readonly stopwatch = inject(Stopwatch);
  protected readonly controlBar = inject(ControlBarState);
}
