import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { DragScroll } from '../../shared/drag-scroll';
import { MAX_TEXT_LENGTH } from '../../shared/form-submission';
import { HorizontalWheelScroll } from '../../shared/horizontal-wheel-scroll';
import { textValue } from '../../shared/input-value';
import { valueOr } from '../../shared/resource-value';
import { matchesText } from '../../shared/text-search';
import { uniqueId } from '../../shared/unique-id';
import { ExpensesApi } from '../expenses-api';

@Component({
  selector: 'app-category-field',
  imports: [DragScroll, HorizontalWheelScroll],
  templateUrl: './category-field.html',
  styleUrl: './category-field.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CategoryField {
  private readonly api = inject(ExpensesApi);
  protected readonly textValue = textValue;
  protected readonly maxTextLength = MAX_TEXT_LENGTH;
  protected readonly id = uniqueId('categoria');

  readonly value = input.required<string>();
  readonly error = input<string | null>(null);
  readonly valueChange = output<string>();

  private readonly categories = rxResource({ stream: () => this.api.listCategories() });
  private readonly sorted = computed(() =>
    [...valueOr(this.categories, [])].sort((a, b) =>
      a.localeCompare(b, 'pt-BR', { sensitivity: 'base' }),
    ),
  );
  protected readonly suggestions = computed(() =>
    this.sorted().filter((option) => matchesText(option, this.value())),
  );
}
