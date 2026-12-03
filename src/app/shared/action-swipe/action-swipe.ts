import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  output,
} from '@angular/core';
import { ActionIcon } from '../actions-menu/action-icon';
import { ACTION_COLORS, ActionId, ItemAction, StartActions } from '../actions-menu/item-action';
import { SwipeAction, SwipeActions } from '../swipe-actions/swipe-actions';

@Component({
  selector: 'app-action-swipe',
  imports: [ActionIcon, SwipeAction, SwipeActions],
  templateUrl: './action-swipe.html',
  styleUrl: './action-swipe.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ActionSwipe {
  readonly startActions = input.required<StartActions>();
  readonly endAction = input.required<ItemAction>();
  readonly disabled = input(false);
  readonly arc = input(false, { transform: booleanAttribute });
  readonly actionRequested = output<ActionId>();

  protected readonly colors = ACTION_COLORS;
  protected readonly mainAction = computed(() => this.startActions()[0]);
  protected readonly extraActions = computed(() => this.startActions().slice(1));
}
