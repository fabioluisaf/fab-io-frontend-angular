import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  input,
  viewChild,
} from '@angular/core';
import { DragScroll } from '../../shared/drag-scroll';
import { InstallmentPlan } from './installment-plan';

const LISTED_INSTALLMENTS = 48;
const WHEEL_STEP = 40;

@Component({
  selector: 'app-installment-count',
  templateUrl: './installment-count.html',
  styleUrl: './installment-count.css',
  imports: [DragScroll],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InstallmentCount {
  readonly plan = input.required<InstallmentPlan>();

  private readonly wheel = viewChild.required<ElementRef<HTMLElement>>('wheel');

  protected readonly options = computed(() => {
    const last = Math.max(LISTED_INSTALLMENTS, this.plan().count());
    return Array.from({ length: last }, (_, index) => index + 1);
  });
  protected readonly last = computed(() => this.options().length);
  private chosenByWheel: number | null = null;
  private wheelDistance = 0;

  constructor() {
    afterRenderEffect(() => {
      const count = this.plan().count();
      this.options();
      const wheel = this.wheel().nativeElement;
      if (count !== this.chosenByWheel && this.indexAt(wheel) !== count - 1) {
        wheel.scrollTop = (count - 1) * this.itemHeight(wheel);
      }
    });
  }

  protected onScroll(): void {
    const wheel = this.wheel().nativeElement;
    const count = this.limited(this.indexAt(wheel) + 1);
    this.chosenByWheel = count;
    if (count !== this.plan().count()) {
      this.plan().setCount(count);
    }
  }

  protected onWheel(event: WheelEvent): void {
    event.preventDefault();
    const wheel = this.wheel().nativeElement;
    const delta = this.wheelPixels(event, wheel);
    if (Math.sign(delta) !== Math.sign(this.wheelDistance)) {
      this.wheelDistance = 0;
    }
    this.wheelDistance += delta;
    if (Math.abs(this.wheelDistance) < WHEEL_STEP) {
      return;
    }
    const step = Math.sign(this.wheelDistance);
    this.wheelDistance = 0;
    this.choose(this.limited(this.plan().count() + step), false);
  }

  protected onDragEnd(): void {
    this.choose(this.limited(this.indexAt(this.wheel().nativeElement) + 1));
  }

  protected onKeydown(event: KeyboardEvent): void {
    const steps: Record<string, number> = {
      ArrowDown: 1,
      ArrowUp: -1,
      PageDown: 5,
      PageUp: -5,
      Home: -this.last(),
      End: this.last(),
    };
    const step = steps[event.key];
    if (step === undefined) {
      return;
    }
    event.preventDefault();
    this.choose(this.limited(this.plan().count() + step));
  }

  protected choose(count: number, animated = true): void {
    this.chosenByWheel = count;
    this.plan().setCount(count);
    const wheel = this.wheel().nativeElement;
    const top = (count - 1) * this.itemHeight(wheel);
    const smooth =
      animated &&
      !wheel.ownerDocument.defaultView?.matchMedia?.(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    if (typeof wheel.scrollTo === 'function') {
      wheel.scrollTo({ top, behavior: smooth ? 'smooth' : 'auto' });
    } else {
      wheel.scrollTop = top;
    }
  }

  private limited(count: number): number {
    return Math.min(this.last(), Math.max(1, count));
  }

  private wheelPixels(event: WheelEvent, wheel: HTMLElement): number {
    if (event.deltaMode === WheelEvent.DOM_DELTA_LINE) {
      return event.deltaY * this.itemHeight(wheel);
    }
    if (event.deltaMode === WheelEvent.DOM_DELTA_PAGE) {
      return event.deltaY * wheel.clientHeight;
    }
    return event.deltaY;
  }

  private indexAt(wheel: HTMLElement): number {
    const height = this.itemHeight(wheel);
    return height > 0 ? Math.round(wheel.scrollTop / height) : this.plan().count() - 1;
  }

  private itemHeight(wheel: HTMLElement): number {
    return wheel.querySelector<HTMLElement>('.wheel-item')?.offsetHeight ?? 0;
  }
}
