import { booleanAttribute, ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-arrow-shape',
  template: '<span class="line"></span>',
  styleUrl: './arrow-shape.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true', '[class.dashed]': 'dashed()' },
})
export class ArrowShape {
  readonly dashed = input(false, { transform: booleanAttribute });
}
