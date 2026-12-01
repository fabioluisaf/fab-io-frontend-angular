import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import {
  LucideCircleCheck,
  LucideCopy,
  LucideLink,
  LucideListPlus,
  LucidePencil,
  LucideRepeat,
  LucideSkipForward,
  LucideTrash,
} from '@lucide/angular';
import { ActionId } from './item-action';

@Component({
  selector: 'app-action-icon',
  imports: [
    LucideCircleCheck,
    LucideCopy,
    LucideLink,
    LucideListPlus,
    LucidePencil,
    LucideRepeat,
    LucideSkipForward,
    LucideTrash,
  ],
  templateUrl: './action-icon.html',
  styleUrl: './action-icon.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true' },
})
export class ActionIcon {
  readonly action = input.required<ActionId>();
}
