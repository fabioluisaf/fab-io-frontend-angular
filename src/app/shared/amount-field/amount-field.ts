import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  output,
} from '@angular/core';
import { centsFormatter, centsFromInput, moveCaretToEnd, placeCaretAtEnd } from '../amount-input';
import { uniqueId } from '../unique-id';

@Component({
  selector: 'app-amount-field',
  templateUrl: './amount-field.html',
  styleUrl: './amount-field.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AmountField {
  private readonly formatCents = centsFormatter();

  readonly cents = input.required<number>();
  readonly replaceOnFocus = input(false, { transform: booleanAttribute });
  readonly error = input<string | null>(null);
  readonly centsChange = output<number>();

  protected readonly id = uniqueId('valor');
  protected readonly text = computed(() => this.formatCents(this.cents()));
  protected readonly width = computed(() => this.text().length + 1);
  private firstClick = false;

  protected onInput(event: Event): void {
    const field = event.target as HTMLInputElement;
    this.centsChange.emit(centsFromInput(field.value));
    field.value = this.formatCents(centsFromInput(field.value));
  }

  protected onFocus(event: Event): void {
    if (this.replaceOnFocus()) {
      (event.target as HTMLInputElement).select();
    } else {
      moveCaretToEnd(event);
    }
  }

  protected onPointerDown(event: PointerEvent): void {
    const field = event.target as HTMLInputElement;
    this.firstClick = field !== field.ownerDocument.activeElement;
  }

  protected onClick(event: MouseEvent): void {
    if (this.firstClick) {
      this.firstClick = false;
      this.prepare(event.target as HTMLInputElement);
    }
  }

  private prepare(field: HTMLInputElement): void {
    if (this.replaceOnFocus()) {
      field.select();
    } else {
      placeCaretAtEnd(field);
    }
  }
}
