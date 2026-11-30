import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import {
  LucideCalendarClock,
  LucideChartColumn,
  LucidePlus,
  LucideReceiptText,
  LucideSettings,
} from '@lucide/angular';
import { SlidingIndicator } from '../shared/sliding-indicator';
import { ControlBarState } from './control-bar-state';

@Component({
  selector: 'app-control-bar',
  imports: [
    RouterLink,
    RouterLinkActive,
    LucideCalendarClock,
    LucideChartColumn,
    LucidePlus,
    LucideReceiptText,
    LucideSettings,
    SlidingIndicator,
  ],
  templateUrl: './control-bar.html',
  styleUrl: './control-bar.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.hidden]': 'state.hidden()',
    '[attr.inert]': 'state.hidden() ? "" : null',
  },
})
export class ControlBar {
  protected readonly state = inject(ControlBarState);

  readonly pendingCount = input(0);
  readonly createOpen = input(false);
  readonly createDisabled = input(false);
  readonly settingsOpen = input(false);
  readonly createRequested = output<void>();
  readonly settingsRequested = output<void>();
}
