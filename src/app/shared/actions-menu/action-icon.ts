import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import {
  LucideCheck,
  LucideCircleCheck,
  LucideCopy,
  LucideLink,
  LucideListChecks,
  LucideListPlus,
  LucidePencil,
  LucideRepeat,
  LucideSkipForward,
  LucideTrash,
  LucideUndo2,
} from '@lucide/angular';
import { ActionId } from './item-action';

@Component({
  selector: 'app-action-icon',
  imports: [
    LucideCheck,
    LucideCircleCheck,
    LucideCopy,
    LucideLink,
    LucideListChecks,
    LucideListPlus,
    LucidePencil,
    LucideRepeat,
    LucideSkipForward,
    LucideTrash,
    LucideUndo2,
  ],
  templateUrl: './action-icon.html',
  styleUrl: './action-icon.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true' },
})
export class ActionIcon {
  readonly action = input.required<ActionId>();
}
