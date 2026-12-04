import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { LucideLibraryBig, LucideListChecks, LucideSettings } from '@lucide/angular';
import { ControlBarState } from '../../control-bar/control-bar-state';
import { SlidingIndicator } from '../../shared/sliding-indicator';
import { StretchingTabs } from '../stretching-tabs';

@Component({
  selector: 'app-stretching-control-bar',
  imports: [
    RouterLink,
    RouterLinkActive,
    LucideLibraryBig,
    LucideListChecks,
    LucideSettings,
    SlidingIndicator,
  ],
  templateUrl: './stretching-control-bar.html',
  styleUrls: ['../../control-bar/control-bar.css', './stretching-control-bar.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.hidden]': 'state.hidden()',
    '[attr.inert]': 'state.hidden() ? "" : null',
  },
})
export class StretchingControlBar {
  protected readonly state = inject(ControlBarState);
  protected readonly tabs = inject(StretchingTabs);

  readonly settingsOpen = input(false);
  readonly settingsRequested = output<void>();
}
