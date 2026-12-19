import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { LucideX } from '@lucide/angular';
import { mediaMatches } from '../media-matches';
import { WIDE_SCREEN_QUERY } from '../wide-screen';
import { ContainScroll } from '../contain-scroll';
import { SheetHandle } from '../sheet-handle';
import { SheetEdgeDrag } from '../sheet-edge-drag';
import { BackdropClick } from '../backdrop-click';

export type CloseReason = 'escape' | 'dismiss';

const DEFAULT_RATIO = 0.75;
const CLOSE_RATIO = 0.75;
const FULL_GAP_PX = 24;
const INTERACTIVE =
  'a, button, input, select, textarea, label, summary, [role="button"], [contenteditable], [tabindex]:not([tabindex="-1"])';

@Component({
  selector: 'app-bottom-sheet',
  imports: [BackdropClick, ContainScroll, LucideX, SheetEdgeDrag, SheetHandle],
  templateUrl: './bottom-sheet.html',
  styleUrl: './bottom-sheet.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BottomSheet {
  private readonly view = inject(DOCUMENT).defaultView;
  private readonly injector = inject(Injector);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private readonly body = viewChild.required<ElementRef<HTMLElement>>('body');

  readonly label = input.required<string>();
  readonly closeGuard = input<((reason: CloseReason) => boolean) | null>(null);
  readonly windowOnWide = input(false, { transform: booleanAttribute });
  readonly opened = output<void>();
  readonly closed = output<void>();

  private readonly wide = mediaMatches(WIDE_SCREEN_QUERY);
  readonly windowed = computed(() => this.windowOnWide() && this.wide());

  protected readonly expanded = signal(false);
  protected readonly dragging = signal(false);
  protected readonly height = signal<number | null>(null);
  protected readonly scrolled = signal(false);

  open(): void {
    this.expanded.set(false);
    this.height.set(null);
    afterNextRender(
      () => {
        this.dialog().nativeElement.showModal();
        this.updateScrolled();
        this.opened.emit();
      },
      { injector: this.injector },
    );
  }

  close(): void {
    this.dialog().nativeElement.close();
  }

  scrollTop(): number {
    return this.body().nativeElement.scrollTop;
  }

  scrollTo(top: number): void {
    this.body().nativeElement.scrollTop = top;
    this.updateScrolled();
  }

  focus(): void {
    this.body().nativeElement.focus({ preventScroll: true });
  }

  protected dismiss(): void {
    if (this.canClose('dismiss')) {
      this.close();
    } else {
      this.height.set(null);
    }
  }

  protected onCancel(event: Event): void {
    if (event.target === this.dialog().nativeElement && !this.canClose('escape')) {
      event.preventDefault();
    }
  }

  protected updateScrolled(): void {
    this.scrolled.set(this.body().nativeElement.scrollTop > 0);
  }

  protected expandOnTap(event: MouseEvent): void {
    const target = event.target as Element | null;
    if (
      this.windowed() ||
      this.expanded() ||
      !target ||
      target === this.dialog().nativeElement ||
      target.closest(INTERACTIVE) ||
      target.closest('.sheet-above, .sheet-actions')
    ) {
      return;
    }
    this.expanded.set(true);
    this.height.set(null);
  }

  protected toggleSize(): void {
    this.expanded.update((expanded) => !expanded);
  }

  protected resize(height: number): void {
    if (this.windowed()) {
      return;
    }
    this.dragging.set(true);
    this.height.set(height);
  }

  protected settle(height: number): void {
    if (this.windowed()) {
      return;
    }
    this.dragging.set(false);
    const viewport = this.view?.innerHeight ?? 0;
    const standard = viewport * DEFAULT_RATIO;
    const full = viewport - FULL_GAP_PX;
    if (height < standard * CLOSE_RATIO) {
      afterNextRender(() => this.dismiss(), { injector: this.injector });
      return;
    }
    this.expanded.set(height > (standard + full) / 2);
    this.height.set(null);
  }

  protected onClosed(): void {
    this.dragging.set(false);
    this.closed.emit();
  }

  private canClose(reason: CloseReason): boolean {
    return this.closeGuard()?.(reason) ?? true;
  }
}
