import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { LucideDynamicIcon } from '@lucide/angular';
import { COVER_ICON_GROUPS } from '../routine-cover/cover-icons';

@Component({
  selector: 'app-cover-picker',
  imports: [LucideDynamicIcon],
  templateUrl: './cover-picker.html',
  styleUrl: './cover-picker.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CoverPicker {
  readonly selected = input<string | null>(null);
  readonly disabled = input(false);
  readonly iconPicked = output<string>();

  protected readonly icons = COVER_ICON_GROUPS.flatMap((group) => group.icons);
}
