import { CurrencyPipe } from '@angular/common';
import { booleanAttribute, ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { LucideChevronDown } from '@lucide/angular';

@Component({
  selector: 'app-collapsible-section',
  imports: [CurrencyPipe, LucideChevronDown],
  templateUrl: './collapsible-section.html',
  styleUrl: './collapsible-section.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.spread]': 'spread()' },
})
export class CollapsibleSection {
  readonly title = input.required<string>();
  readonly total = input.required<number>();
  readonly estimated = input(false);
  readonly count = input<number | null>(null);
  readonly open = input(false);
  readonly spread = input(false, { transform: booleanAttribute });
  readonly openChange = output<boolean>();

  protected toggled(event: Event): void {
    const { open } = event.target as HTMLDetailsElement;
    if (open !== this.open()) {
      this.openChange.emit(open);
    }
  }
}
