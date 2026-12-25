import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';
import { LucidePlus, LucideSettings } from '@lucide/angular';
import { ControlBarState } from '../../control-bar/control-bar-state';

@Component({
  selector: 'app-fueling-control-bar',
  imports: [LucidePlus, LucideSettings],
  templateUrl: './fueling-control-bar.html',
  styleUrls: ['../../control-bar/control-bar.css', './fueling-control-bar.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.hidden]': 'state.hidden()',
    '[attr.inert]': 'state.hidden() ? "" : null',
  },
})
export class FuelingControlBar {
  protected readonly state = inject(ControlBarState);

  readonly canAdd = input(false);
  readonly settingsOpen = input(false);
  readonly addRequested = output<void>();
  readonly settingsRequested = output<void>();
}
