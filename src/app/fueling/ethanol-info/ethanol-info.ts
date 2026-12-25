import { DatePipe, DecimalPipe, PercentPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';
import { LucideInfo } from '@lucide/angular';
import { uniqueId } from '../../shared/unique-id';
import { Fill } from '../fueling';

@Component({
  selector: 'app-ethanol-info',
  imports: [DatePipe, DecimalPipe, LucideInfo, PercentPipe],
  templateUrl: './ethanol-info.html',
  styleUrl: './ethanol-info.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.open]': 'open()' },
})
export class EthanolInfo {
  readonly fill = input.required<Fill>();

  protected readonly panelId = uniqueId('conta-alcool');
  protected readonly anchorName = `--${this.panelId}`;
  protected readonly open = signal(false);

  protected onToggle(event: Event): void {
    this.open.set((event as ToggleEvent).newState === 'open');
  }
}
