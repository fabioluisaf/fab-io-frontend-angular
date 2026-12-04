import { computed, Injectable, OnDestroy, signal } from '@angular/core';

const TICK_MS = 10;

@Injectable({ providedIn: 'root' })
export class Stopwatch implements OnDestroy {
  private readonly accumulatedMs = signal(0);
  private readonly startedAt = signal<number | null>(null);
  private readonly now = signal(Date.now());
  private timer: ReturnType<typeof setInterval> | null = null;

  readonly running = computed(() => this.startedAt() !== null);
  readonly elapsedMs = computed(() => {
    const startedAt = this.startedAt();
    const current = startedAt === null ? 0 : Math.max(0, this.now() - startedAt);
    return this.accumulatedMs() + current;
  });
  readonly display = computed(() => {
    const total = this.elapsedMs();
    const minutes = Math.floor(total / 60_000);
    const seconds = Math.floor(total / 1000) % 60;
    const hundredths = Math.floor((total % 1000) / 10);
    return `${pad(minutes, 2)}:${pad(seconds, 2)}.${pad(hundredths, 2)}`;
  });

  toggle(): void {
    if (this.running()) {
      this.pause();
    } else {
      this.start();
    }
  }

  start(): void {
    if (this.running()) {
      return;
    }
    const now = Date.now();
    this.now.set(now);
    this.startedAt.set(now);
    this.timer = setInterval(() => this.now.set(Date.now()), TICK_MS);
  }

  pause(): void {
    const startedAt = this.startedAt();
    if (startedAt === null) {
      return;
    }
    this.accumulatedMs.update((total) => total + Math.max(0, Date.now() - startedAt));
    this.startedAt.set(null);
    this.stopTimer();
  }

  reset(): void {
    this.stopTimer();
    this.startedAt.set(null);
    this.accumulatedMs.set(0);
  }

  ngOnDestroy(): void {
    this.stopTimer();
  }

  private stopTimer(): void {
    if (this.timer !== null) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }
}

function pad(value: number, digits: number): string {
  return String(value).padStart(digits, '0');
}
