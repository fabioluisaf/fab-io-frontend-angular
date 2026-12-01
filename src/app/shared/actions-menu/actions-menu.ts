import { ChangeDetectionStrategy, Component, input, output, signal } from '@angular/core';
import { LucideEllipsis } from '@lucide/angular';
import { uniqueId } from '../unique-id';
import { ActionIcon } from './action-icon';
import { ActionId, DELETE_ACTION, EDIT_ACTION, ItemAction } from './item-action';

@Component({
  selector: 'app-actions-menu',
  imports: [ActionIcon, LucideEllipsis],
  templateUrl: './actions-menu.html',
  styleUrl: './actions-menu.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.open]': 'open()',
    '(click)': '$event.stopPropagation()',
  },
})
export class ActionsMenu {
  readonly label = input.required<string>();
  readonly actions = input<readonly ItemAction[]>([EDIT_ACTION, DELETE_ACTION]);
  readonly actionRequested = output<ActionId>();
  readonly editRequested = output<void>();
  readonly deleteRequested = output<void>();

  protected readonly menuId = uniqueId('acoes');
  protected readonly anchorName = `--${this.menuId}`;
  protected readonly open = signal(false);

  protected onToggle(event: Event): void {
    this.open.set((event as ToggleEvent).newState === 'open');
  }

  protected request(action: ActionId, menu: HTMLElement): void {
    menu.hidePopover();
    this.actionRequested.emit(action);
    if (action === 'edit') {
      this.editRequested.emit();
    } else if (action === 'delete') {
      this.deleteRequested.emit();
    }
  }
}
