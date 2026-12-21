import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  linkedSignal,
  LOCALE_ID,
  output,
  signal,
} from '@angular/core';
import { LucideChevronLeft, LucideChevronRight } from '@lucide/angular';
import { DateRange, orderedRange } from '../date-range';
import { addMonths, isoDate, parseIsoDate, todayIsoDate } from '../iso-date';

const WEEKDAYS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
const CELLS_PER_MONTH = 42;

interface RangeDay {
  iso: string;
  day: number;
  label: string;
}

interface RangeMonth {
  key: string;
  title: string;
  cells: (RangeDay | null)[];
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

@Component({
  selector: 'app-range-calendar',
  imports: [LucideChevronLeft, LucideChevronRight],
  templateUrl: './range-calendar.html',
  styleUrl: './range-calendar.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RangeCalendar {
  private readonly locale = inject(LOCALE_ID);

  readonly range = input<DateRange | null>(null);
  readonly picked = output<DateRange>();

  protected readonly weekdays = WEEKDAYS;
  protected readonly today = todayIsoDate();
  protected readonly anchor = signal<string | null>(null);
  protected readonly hovered = signal<string | null>(null);

  protected readonly firstMonth = linkedSignal(() =>
    addMonths((this.range()?.end ?? this.today).slice(0, 7), -1),
  );

  protected readonly shown = computed<DateRange | null>(() => {
    const anchor = this.anchor();
    return anchor ? orderedRange(anchor, this.hovered() ?? anchor) : this.range();
  });

  protected readonly hint = computed(() =>
    this.anchor() ? 'Agora escolha o último dia' : 'Escolha o primeiro dia',
  );

  protected readonly months = computed<RangeMonth[]>(() => {
    const first = this.firstMonth();
    const title = new Intl.DateTimeFormat(this.locale, { month: 'long', year: 'numeric' });
    const label = new Intl.DateTimeFormat(this.locale, { dateStyle: 'full' });
    return [first, addMonths(first, 1)].map((key) => {
      const start = parseIsoDate(key);
      const year = start.getFullYear();
      const month = start.getMonth();
      const length = new Date(year, month + 1, 0).getDate();
      const days = Array.from({ length }, (_, index) => {
        const date = new Date(year, month, index + 1);
        return { iso: isoDate(date), day: index + 1, label: label.format(date) };
      });
      const leading = Array.from({ length: start.getDay() }, () => null);
      const trailing = Array.from(
        { length: CELLS_PER_MONTH - leading.length - days.length },
        () => null,
      );
      return {
        key,
        title: capitalize(title.format(start)),
        cells: [...leading, ...days, ...trailing],
      };
    });
  });

  protected step(direction: number): void {
    this.firstMonth.update((month) => addMonths(month, direction));
  }

  protected pick(day: string): void {
    const anchor = this.anchor();
    if (!anchor) {
      this.anchor.set(day);
      return;
    }
    this.anchor.set(null);
    this.hovered.set(null);
    this.picked.emit(orderedRange(anchor, day));
  }

  protected inRange(day: string): boolean {
    const shown = this.shown();
    return shown !== null && day >= shown.start && day <= shown.end;
  }
}
