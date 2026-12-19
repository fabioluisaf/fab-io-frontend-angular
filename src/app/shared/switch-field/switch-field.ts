import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';

@Component({
  selector: 'app-switch-field',
  templateUrl: './switch-field.html',
  styleUrl: './switch-field.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SwitchField {
  readonly label = input.required<string>();
  readonly offLabel = input.required<string>();
  readonly onLabel = input.required<string>();
  readonly checked = model.required<boolean>();

  protected onToggle(event: Event): void {
    this.checked.set((event.target as HTMLInputElement).checked);
  }
}
