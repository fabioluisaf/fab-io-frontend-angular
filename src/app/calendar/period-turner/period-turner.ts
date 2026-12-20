import {
  computed,
  DestroyRef,
  inject,
  linkedSignal,
  Signal,
  signal,
  WritableSignal,
} from '@angular/core';
import { addDays } from '../../shared/iso-date';
import { prefersReducedMotion } from '../../shared/reduced-motion';
import { headTo, periodAt, PeriodTrack, stillAt } from './period-track';

const WHEEL_STEP_PX = 50;
const WHEEL_INTERVAL_MS = 90;
const WHEEL_PAUSE_MS = 200;
const LIST_END_PAUSE_MS = 300;
const TURN_MS = 320;
const RETURN_MS = 800;

export type PeriodTime = 'past' | 'today' | 'future';
export type TodaySide = 'before' | 'after';

export interface PeriodSlot {
  slot: number;
  period: string;
}

export interface PeriodTurnerOptions {
  period: WritableSignal<string>;
  current: Signal<string>;
  lastDate: Signal<string>;
  days: number;
  slotsAround: number;
  content: string;
  list: string;
}

export class PeriodTurner {
  private readonly track = linkedSignal<string, PeriodTrack>({
    source: () => this.options.period(),
    computation: (period, previous) =>
      previous && periodAt(previous.value, previous.value.goal) === period
        ? previous.value
        : stillAt(period, this.options.days),
  });
  readonly position = computed(() => this.track().position);
  readonly moving = computed(() => this.track().goal !== 0);
  private readonly center = computed(() => Math.round(this.position()));
  private readonly path = computed(() => this.track(), {
    equal: (a, b) =>
      a.anchor === b.anchor && a.goal === b.goal && a.skippedSlots === b.skippedSlots,
  });
  readonly slots = computed(() => {
    const { slotsAround, lastDate } = this.options;
    return Array.from({ length: 2 * slotsAround + 1 }, (_, index): PeriodSlot => {
      const slot = this.center() + index - slotsAround;
      return { slot, period: periodAt(this.path(), slot) };
    }).filter(({ period }) => period <= lastDate());
  });
  readonly todaySide = computed((): TodaySide | null => {
    const current = this.options.current();
    if (this.options.period() === current) {
      return null;
    }
    return this.options.period() > current ? 'before' : 'after';
  });
  private readonly returns = signal(false);
  readonly returning = this.returns.asReadonly();
  private frame = 0;
  private firstPressed: Element | null = null;
  private wheelDistance = 0;
  private lastWheel = -Infinity;
  private lastWheelStep = -Infinity;
  private lastListWheel = -Infinity;

  constructor(private readonly options: PeriodTurnerOptions) {
    inject(DestroyRef).onDestroy(() => cancelAnimationFrame(this.frame));
  }

  open(period: string): void {
    this.moveTo(period, TURN_MS, easeOut);
  }

  returnToToday(): void {
    this.moveTo(this.options.current(), RETURN_MS, easeInOut);
    this.returns.set(this.moving());
  }

  keepTextUnselected(event: MouseEvent): void {
    const pressed = closest(event, this.options.content);
    if (event.detail <= 1) {
      this.firstPressed = pressed;
    } else if (!pressed || pressed !== this.firstPressed) {
      event.preventDefault();
    }
  }

  onArrow(event: Event, steps: number): void {
    if (event.target === event.currentTarget) {
      event.preventDefault();
      this.step(steps);
    }
  }

  onWheel(event: WheelEvent): void {
    if (event.ctrlKey) {
      return;
    }
    const isVertical = Math.abs(event.deltaY) > Math.abs(event.deltaX);
    if (isVertical && this.scrollsList(event)) {
      this.lastListWheel = event.timeStamp;
      return;
    }
    event.preventDefault();
    if (isVertical && event.timeStamp - this.lastListWheel < LIST_END_PAUSE_MS) {
      this.lastListWheel = event.timeStamp;
      return;
    }
    this.turn(isVertical ? event.deltaY : event.deltaX, event.timeStamp);
  }

  private moveTo(period: string, duration: number, ease: (progress: number) => number): void {
    if (period > this.options.lastDate() || period === this.options.period()) {
      return;
    }
    cancelAnimationFrame(this.frame);
    this.returns.set(false);
    if (prefersReducedMotion(window)) {
      this.options.period.set(period);
      return;
    }
    const track = headTo(this.track(), period);
    const start = performance.now();
    this.track.set(track);
    this.options.period.set(period);
    const advance = (now: number) => {
      const progress = Math.min(1, Math.max(0, (now - start) / duration));
      if (progress === 1) {
        this.track.set(stillAt(period, this.options.days));
        this.returns.set(false);
        return;
      }
      const position = track.position + (track.goal - track.position) * ease(progress);
      this.track.set({ ...track, position });
      this.frame = requestAnimationFrame(advance);
    };
    this.frame = requestAnimationFrame(advance);
  }

  private turn(distance: number, time: number): void {
    const continues =
      time - this.lastWheel < WHEEL_PAUSE_MS &&
      Math.sign(distance) === Math.sign(this.wheelDistance);
    this.wheelDistance = continues ? this.wheelDistance + distance : distance;
    this.lastWheel = time;
    if (
      Math.abs(this.wheelDistance) < WHEEL_STEP_PX ||
      time - this.lastWheelStep < WHEEL_INTERVAL_MS
    ) {
      return;
    }
    this.step(Math.sign(this.wheelDistance));
    this.wheelDistance = 0;
    this.lastWheelStep = time;
  }

  private step(steps: number): void {
    this.open(addDays(this.options.period(), steps * this.options.days));
  }

  private scrollsList(event: WheelEvent): boolean {
    const list = closest(event, this.options.list);
    if (!list) {
      return false;
    }
    const room =
      event.deltaY > 0 ? list.scrollHeight - list.clientHeight - list.scrollTop : list.scrollTop;
    return room > 1;
  }
}

export function periodTime(period: string, current: string): PeriodTime {
  if (period === current) {
    return 'today';
  }
  return period < current ? 'past' : 'future';
}

function closest({ target }: Event, selector: string): Element | null {
  return target instanceof Element ? target.closest(selector) : null;
}

function easeOut(progress: number): number {
  return 1 - (1 - progress) ** 3;
}

function easeInOut(progress: number): number {
  return (1 - Math.cos(Math.PI * progress)) / 2;
}
