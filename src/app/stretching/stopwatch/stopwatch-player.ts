import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  input,
  viewChild,
} from '@angular/core';
import { ControlBarState } from '../../control-bar/control-bar-state';
import { prefersReducedMotion } from '../../shared/reduced-motion';
import { SLIDING_INDICATOR_DURATION_MS } from '../../shared/sliding-indicator';
import { Stopwatch } from './stopwatch';
import { StopwatchDock } from './stopwatch-dock';

@Component({
  selector: 'app-stopwatch-player',
  templateUrl: './stopwatch-player.html',
  styleUrl: './stopwatch-player.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.docked]': 'docked()',
    '[class.hidden]': 'hidden()',
    '[class.instant]': '!docked() && dock.state() !== "none"',
    '[attr.inert]': 'hidden() ? "" : null',
  },
})
export class StopwatchPlayer {
  protected readonly stopwatch = inject(Stopwatch);
  protected readonly controlBar = inject(ControlBarState);
  protected readonly dock = inject(StopwatchDock);
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  private readonly destroyRef = inject(DestroyRef);
  readonly docked = input(false, { transform: booleanAttribute });
  private readonly player = viewChild.required<ElementRef<HTMLElement>>('player');

  constructor() {
    afterNextRender(() => {
      const dialog = this.host.closest('dialog');
      if (this.docked() && dialog) {
        this.followSheet(dialog);
      }
    });
  }

  protected hidden(): boolean {
    return !this.docked() && (this.controlBar.hidden() || this.dock.state() === 'docked');
  }

  protected toggleLabel(): string {
    if (this.stopwatch.running()) {
      return 'Pausar';
    }

    return this.stopwatch.elapsedMs() > 0 ? 'Continuar' : 'Iniciar';
  }

  protected toggle(): void {
    this.stopwatch.toggle();
    this.swell();
  }

  protected reset(): void {
    this.stopwatch.reset();
    this.swell();
  }

  private followSheet(dialog: HTMLDialogElement): void {
    const view = this.host.ownerDocument.defaultView;
    if (!view) {
      return;
    }
    let frame = 0;
    const visible = () => dialog.open || dialog.checkVisibility();
    const follow = () => {
      const player = this.player().nativeElement;
      const restBottom = parseFloat(
        getComputedStyle(this.host).getPropertyValue('--stopwatch-rest-bottom'),
      );
      const restTop = view.innerHeight - (restBottom || 0) - player.offsetHeight;
      const shift = Math.max(0, this.host.getBoundingClientRect().top - restTop);
      player.style.translate = shift > 0 ? `0 ${-shift}px` : '';
      if (visible()) {
        frame = view.requestAnimationFrame(follow);
      } else {
        frame = 0;
        player.style.translate = '';
        this.dock.release();
      }
    };
    const start = () => {
      if (dialog.open && frame === 0) {
        this.dock.dock();
        follow();
      }
    };
    const observer = new MutationObserver(start);
    observer.observe(dialog, { attributes: true, attributeFilter: ['open'] });
    start();
    this.destroyRef.onDestroy(() => {
      observer.disconnect();
      view.cancelAnimationFrame(frame);
      if (frame !== 0) {
        this.dock.release();
      }
    });
  }

  private swell(): void {
    const player = this.player().nativeElement;
    if (prefersReducedMotion(player.ownerDocument.defaultView)) {
      return;
    }
    player.animate?.([{ scale: '1' }, { scale: '1.04' }, { scale: '1' }], {
      duration: SLIDING_INDICATOR_DURATION_MS,
      easing: 'ease-in-out',
    });
  }
}
