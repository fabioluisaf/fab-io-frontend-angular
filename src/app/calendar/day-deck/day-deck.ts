import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  linkedSignal,
  model,
  viewChild,
} from '@angular/core';
import { LucideArrowLeft, LucideArrowRight } from '@lucide/angular';
import { CurrentDay } from '../../core/current-day';
import { Expense } from '../../expenses/expense';
import { PlanEntry } from '../../planning/plan';
import { dayDistance } from '../../shared/day-distance';
import { addDays } from '../../shared/iso-date';
import { prefersReducedMotion } from '../../shared/reduced-motion';
import { CalendarEntry, calendarTotal, CalendarTotal } from '../calendar';
import { DayExpenses } from '../day-expenses/day-expenses';
import { dateAt, DeckTrack, headTo, stillAt } from './deck-track';

const CARDS_AROUND = 3;
const WHEEL_STEP_PX = 50;
const WHEEL_INTERVAL_MS = 90;
const WHEEL_PAUSE_MS = 200;
const LIST_END_PAUSE_MS = 300;
const TURN_MS = 320;
const RETURN_MS = 800;

interface DayCard {
  slot: number;
  date: string;
  total: CalendarTotal;
  time: 'past' | 'today' | 'future';
  distance: string;
}

@Component({
  selector: 'app-day-deck',
  imports: [DayExpenses, LucideArrowLeft, LucideArrowRight],
  templateUrl: './day-deck.html',
  styleUrl: './day-deck.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DayDeck {
  private readonly deck = viewChild.required<ElementRef<HTMLElement>>('deck');

  protected readonly today = inject(CurrentDay).date;

  readonly entries = input.required<readonly CalendarEntry[]>();
  readonly realized = input.required<readonly Expense[]>();
  readonly planned = input.required<readonly PlanEntry[]>();
  readonly lastDate = input.required<string>();
  readonly date = model.required<string>();

  private readonly track = linkedSignal<string, DeckTrack>({
    source: this.date,
    computation: (date, previous) =>
      previous && dateAt(previous.value, previous.value.goal) === date
        ? previous.value
        : stillAt(date),
  });
  protected readonly position = computed(() => this.track().position);
  private readonly center = computed(() => Math.round(this.position()));
  private readonly path = computed(() => this.track(), {
    equal: (a, b) => a.anchor === b.anchor && a.goal === b.goal && a.skippedDays === b.skippedDays,
  });
  protected readonly cards = computed(() => {
    const today = this.today();
    return Array.from({ length: 2 * CARDS_AROUND + 1 }, (_, index): DayCard => {
      const slot = this.center() + index - CARDS_AROUND;
      const date = dateAt(this.path(), slot);
      return {
        slot,
        date,
        total: calendarTotal(this.entries(), date),
        time: date === today ? 'today' : date < today ? 'past' : 'future',
        distance: dayDistance(date, today),
      };
    }).filter(({ date }) => date <= this.lastDate());
  });
  protected readonly todaySide = computed(() => {
    if (this.date() === this.today()) {
      return null;
    }
    return this.date() > this.today() ? 'before' : 'after';
  });
  private frame = 0;
  private firstPressed: Element | null = null;
  private wheelDistance = 0;
  private lastWheel = -Infinity;
  private lastWheelStep = -Infinity;
  private lastListWheel = -Infinity;

  constructor() {
    inject(DestroyRef).onDestroy(() => cancelAnimationFrame(this.frame));
  }

  protected open(date: string): void {
    this.moveTo(date, TURN_MS, easeOut);
  }

  protected returnToToday(): void {
    this.deck().nativeElement.focus({ preventScroll: true });
    this.moveTo(this.today(), RETURN_MS, easeInOut);
  }

  protected keepTextUnselected(event: MouseEvent): void {
    const pressed = currentCardOf(event);
    if (event.detail <= 1) {
      this.firstPressed = pressed;
    } else if (!pressed || pressed !== this.firstPressed) {
      event.preventDefault();
    }
  }

  protected onArrow(event: Event, days: number): void {
    if (event.target === event.currentTarget) {
      event.preventDefault();
      this.step(days);
    }
  }

  protected onWheel(event: WheelEvent): void {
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

  private moveTo(date: string, duration: number, ease: (progress: number) => number): void {
    if (date > this.lastDate() || date === this.date()) {
      return;
    }
    cancelAnimationFrame(this.frame);
    if (prefersReducedMotion(window)) {
      this.date.set(date);
      return;
    }
    const track = headTo(this.track(), date);
    const start = performance.now();
    this.track.set(track);
    this.date.set(date);
    const advance = (now: number) => {
      const progress = Math.min(1, Math.max(0, (now - start) / duration));
      if (progress === 1) {
        this.track.set(stillAt(date));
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

  private step(days: number): void {
    this.open(addDays(this.date(), days));
  }

  private scrollsList(event: WheelEvent): boolean {
    const list = currentCardOf(event) && (event.target as Element).closest('.sheet');
    if (!list) {
      return false;
    }
    const room =
      event.deltaY > 0 ? list.scrollHeight - list.clientHeight - list.scrollTop : list.scrollTop;
    return room > 1;
  }
}

function currentCardOf({ target }: Event): Element | null {
  return target instanceof Element ? target.closest('.card.current') : null;
}

function easeOut(progress: number): number {
  return 1 - (1 - progress) ** 3;
}

function easeInOut(progress: number): number {
  return (1 - Math.cos(Math.PI * progress)) / 2;
}
