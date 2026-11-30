import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { DragScroll } from '../../shared/drag-scroll';
import { MAX_TEXT_LENGTH } from '../../shared/form-submission';
import { HorizontalWheelScroll } from '../../shared/horizontal-wheel-scroll';
import { textValue } from '../../shared/input-value';
import { matchesText } from '../../shared/text-search';
import { uniqueId } from '../../shared/unique-id';
import { PlanningGroups } from '../planning-groups';

@Component({
  selector: 'app-group-field',
  imports: [DragScroll, HorizontalWheelScroll],
  templateUrl: './group-field.html',
  styleUrl: './group-field.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GroupField {
  private readonly groups = inject(PlanningGroups);
  protected readonly textValue = textValue;
  protected readonly maxTextLength = MAX_TEXT_LENGTH;
  protected readonly id = uniqueId('grupo-planejamento');

  readonly value = input.required<string>();
  readonly valueChange = output<string>();

  protected readonly suggestions = computed(() => {
    const names = this.groups.names();
    return names.includes(this.value())
      ? names
      : names.filter((name) => matchesText(name, this.value()));
  });

  protected choose(name: string): void {
    this.valueChange.emit(name === this.value() ? '' : name);
  }
}
