import { booleanAttribute, ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { SelectorOption } from '../segmented-selector/segmented-selector';
import { uniqueId } from '../unique-id';

@Component({
  selector: 'app-radio-list',
  templateUrl: './radio-list.html',
  styleUrl: './radio-list.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RadioList<T extends string> {
  protected readonly name = uniqueId('opcoes');

  readonly label = input.required<string>();
  readonly options = input.required<readonly SelectorOption<T>[]>();
  readonly value = input.required<T>();
  readonly fontSizePreview = input(false, { transform: booleanAttribute });
  readonly valueChange = output<T>();
}
