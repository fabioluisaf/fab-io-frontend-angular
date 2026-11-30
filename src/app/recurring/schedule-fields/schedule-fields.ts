import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  model,
} from '@angular/core';
import { LucideMinus, LucidePlus } from '@lucide/angular';
import {
  SegmentedSelector,
  SelectorOption,
} from '../../shared/segmented-selector/segmented-selector';
import {
  describeFrequency,
  FREQUENCIES,
  Repetition,
  REPETITION_LABELS,
  sortWeekdays,
  Weekday,
  WEEKDAYS,
} from '../recurring';

const MAX_INTERVAL = 99;

@Component({
  selector: 'app-schedule-fields',
  imports: [LucideMinus, LucidePlus, SegmentedSelector],
  templateUrl: './schedule-fields.html',
  styleUrl: './schedule-fields.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ScheduleFields {
  readonly allowOnce = input(false, { transform: booleanAttribute });
  readonly repetition = model.required<Repetition>();
  readonly interval = model.required<number>();
  readonly weekdays = model.required<readonly Weekday[]>();

  protected readonly weekdayOptions = WEEKDAYS;
  protected readonly options = computed<SelectorOption<Repetition>[]>(() =>
    (this.allowOnce() ? (['UMA_VEZ', ...FREQUENCIES] as const) : FREQUENCIES).map((value) => ({
      value,
      label: REPETITION_LABELS[value],
    })),
  );
  protected readonly intervalText = computed(() => {
    const repetition = this.repetition();
    return repetition === 'UMA_VEZ' ? null : describeFrequency(repetition, this.interval());
  });

  protected changeInterval(step: number): void {
    this.interval.update((interval) => Math.min(MAX_INTERVAL, Math.max(1, interval + step)));
  }

  protected toggle(weekday: Weekday): void {
    const current = this.weekdays();
    const next = current.includes(weekday)
      ? current.filter((value) => value !== weekday)
      : [...current, weekday];
    if (next.length > 0) {
      this.weekdays.set(sortWeekdays(next));
    }
  }
}
