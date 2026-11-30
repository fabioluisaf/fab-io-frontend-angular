import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { DragScroll } from '../../shared/drag-scroll';
import { HorizontalWheelScroll } from '../../shared/horizontal-wheel-scroll';

@Component({
  selector: 'app-category-chips',
  imports: [DragScroll, HorizontalWheelScroll],
  templateUrl: './category-chips.html',
  styleUrl: './category-chips.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CategoryChips {
  readonly categories = input.required<readonly string[]>();
  readonly selected = input.required<readonly string[]>();
  readonly toggled = output<string>();
}
