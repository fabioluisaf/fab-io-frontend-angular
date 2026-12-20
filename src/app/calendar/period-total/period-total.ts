import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { CalendarTotal } from '../calendar';

@Component({
  selector: 'app-period-total',
  imports: [CurrencyPipe],
  template: `
    @let value = total();
    <span class="realized">{{ value.realized | currency }}</span>
    <span class="expected"
      >&ngsp;de {{ value.estimated ? '~' : '' }}{{ value.total | currency }}</span
    >
  `,
  styles: `
    :host {
      display: block;
      overflow: hidden;
      color: var(--color-text-muted);
      font-size: calc(1rem * var(--font-scale));
      font-style: normal;
      font-variant-numeric: tabular-nums;
      font-weight: 400;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    :host(.stacking) {
      container-type: inline-size;
    }

    .realized {
      color: var(--color-text);
      font-weight: 700;
    }

    @container (max-width: 11em) {
      .realized,
      .expected {
        display: block;
        overflow: hidden;
        text-overflow: ellipsis;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PeriodTotal {
  readonly total = input.required<CalendarTotal>();
}
