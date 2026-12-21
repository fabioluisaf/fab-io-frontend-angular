import { formatDate } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  LOCALE_ID,
  model,
  signal,
  viewChild,
} from '@angular/core';
import { LucideCalendarRange } from '@lucide/angular';
import { DateRange } from '../../shared/date-range';
import { parseIsoDate } from '../../shared/iso-date';
import { RangeCalendar } from '../../shared/range-calendar/range-calendar';
import { uniqueId } from '../../shared/unique-id';

@Component({
  selector: 'app-period-filter',
  imports: [LucideCalendarRange, RangeCalendar],
  templateUrl: './period-filter.html',
  styleUrl: './period-filter.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PeriodFilter {
  private readonly locale = inject(LOCALE_ID);
  private readonly panel = viewChild.required<ElementRef<HTMLElement>>('panel');

  readonly range = model<DateRange | null>(null);

  protected readonly panelId = uniqueId('periodo');
  protected readonly open = signal(false);
  protected readonly label = computed(() => {
    const range = this.range();
    if (!range) {
      return 'Período';
    }
    const format = (iso: string) => formatDate(parseIsoDate(iso), 'dd/MM/yy', this.locale);
    return `${format(range.start)} – ${format(range.end)}`;
  });
  protected readonly description = computed(() => {
    const range = this.range();
    if (!range) {
      return 'Filtrar por período';
    }
    const format = (iso: string) => formatDate(parseIsoDate(iso), 'longDate', this.locale);
    return `Período de ${format(range.start)} a ${format(range.end)}`;
  });

  protected onToggle(event: Event): void {
    this.open.set((event as ToggleEvent).newState === 'open');
  }

  protected choose(range: DateRange | null): void {
    this.range.set(range);
    this.panel().nativeElement.hidePopover();
  }
}
