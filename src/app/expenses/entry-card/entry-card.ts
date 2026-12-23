import { CurrencyPipe, DOCUMENT, NgOptimizedImage } from '@angular/common';
import {
  afterNextRender,
  afterRenderEffect,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  model,
  output,
  signal,
} from '@angular/core';
import { LucideChevronDown, LucideRepeat } from '@lucide/angular';
import { Institution } from '../../payment-methods/institution';
import {
  PAYMENT_TYPE_LABELS,
  paymentColorOf,
  PaymentType,
} from '../../payment-methods/payment-type';
import { ActionSwipe } from '../../shared/action-swipe/action-swipe';
import { ActionsMenu } from '../../shared/actions-menu/actions-menu';
import { ActionId, ItemAction, StartActions } from '../../shared/actions-menu/item-action';
import { ArrowShape } from '../../shared/arrow-shape/arrow-shape';
import { checkedValue } from '../../shared/input-value';
import { mediaMatches } from '../../shared/media-matches';
import { WIDE_SCREEN_QUERY } from '../../shared/wide-screen';

export interface EntryCardItem {
  name: string;
  description: string | null;
  institution: Institution;
  paymentType: PaymentType;
}

export interface EntryTag {
  label: string;
  kind?: 'category' | 'payment';
  icon?: 'recurring';
  imageUrl?: string | null;
  warning?: boolean;
  shrinkable?: boolean;
}

export const RECURRING_TAG: EntryTag = { label: 'Recorrente', icon: 'recurring' };

export function categoryTag(category: string): EntryTag {
  return { label: category, kind: 'category' };
}

export function paymentTag({
  institution,
  paymentType,
}: Pick<EntryCardItem, 'institution' | 'paymentType'>): EntryTag {
  return {
    label: `${institution.name} · ${PAYMENT_TYPE_LABELS[paymentType]}`,
    kind: 'payment',
    imageUrl: institution.iconUrl,
    shrinkable: true,
  };
}

function isCut(element: HTMLElement): boolean {
  return element.scrollWidth > element.clientWidth;
}

@Component({
  selector: 'app-entry-card',
  imports: [
    ActionsMenu,
    ActionSwipe,
    ArrowShape,
    CurrencyPipe,
    LucideChevronDown,
    LucideRepeat,
    NgOptimizedImage,
  ],
  templateUrl: './entry-card.html',
  styleUrls: ['./entry-card.css', './entry-card-arrow.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.planned]': 'planned()',
    '[class.compact]': 'compact()',
    '[class.attention]': 'attention()',
    '[class.dashed]': 'dashed()',
    '[class.arrow]': 'arrow()',
    '[class.expandable]': 'expandable()',
    '[class.selectable]': 'selectable()',
    '[class.selected]': 'selectable() && selected()',
    '(click)': 'toggleExpanded()',
  },
})
export class EntryCard {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly view = inject(DOCUMENT).defaultView;

  readonly entry = input.required<EntryCardItem>();
  readonly amount = input.required<number>();
  readonly tags = input.required<readonly EntryTag[]>();
  readonly actionsLabel = input.required<string>();
  readonly noun = input('gasto');
  readonly estimated = input(false);
  readonly nameSuffix = input<string | null>(null);
  readonly amountSuffix = input<string | null>(null);
  readonly planned = input(false, { transform: booleanAttribute });
  readonly attention = input(false);
  readonly dashed = input(false, { transform: booleanAttribute });
  readonly arrow = input(false, { transform: booleanAttribute });
  readonly detailsId = input<string | null>(null);
  readonly expanded = model(false);
  readonly uniform = input(true);
  readonly selectable = input(false, { transform: booleanAttribute });
  readonly selected = input(false);
  readonly busy = input(false);
  readonly startActions = input.required<StartActions>();
  readonly endAction = input.required<ItemAction>();

  readonly selectedChange = output<boolean>();
  readonly actionRequested = output<ActionId>();

  protected readonly checkedValue = checkedValue;
  readonly menuExtras = input<readonly ItemAction[]>([]);
  protected readonly menuActions = computed(() => [
    ...this.startActions(),
    ...this.menuExtras(),
    this.endAction(),
  ]);
  protected readonly wide = mediaMatches(WIDE_SCREEN_QUERY);
  protected readonly category = computed(
    () => this.tags().find(({ kind }) => kind === 'category')?.label,
  );
  protected readonly showsPayment = computed(() =>
    this.tags().some(({ kind }) => kind === 'payment'),
  );
  protected readonly paymentLabel = computed(() => PAYMENT_TYPE_LABELS[this.entry().paymentType]);
  protected readonly shownTags = computed(() =>
    this.wide() ? this.tags().filter(({ kind }) => !kind) : this.tags(),
  );
  private readonly textCut = signal(false);
  protected readonly compact = computed(() => this.uniform() && !this.expanded());
  protected readonly paymentColor = computed(() => paymentColorOf(this.entry().paymentType));
  protected readonly expandable = computed(
    () => this.expanded() || this.textCut() || this.detailsId() !== null,
  );

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterRenderEffect({
      read: () => {
        this.entry();
        this.shownTags();
        this.compact();
        this.measureText();
      },
    });
    afterNextRender(() => {
      if (!this.view?.ResizeObserver) {
        return;
      }
      const observer = new this.view.ResizeObserver(() => this.measureText());
      observer.observe(this.host.nativeElement);
      destroyRef.onDestroy(() => observer.disconnect());
    });
  }

  protected toggleExpanded(): void {
    if (this.expandable() && !this.view?.getSelection()?.toString()) {
      this.expanded.update((expanded) => !expanded);
    }
  }

  private measureText(): void {
    if (this.expanded()) {
      return;
    }
    const element = this.host.nativeElement;
    this.textCut.set(
      [
        ...element.querySelectorAll<HTMLElement>('.name, .description, .tag-label, .origin-text'),
      ].some(isCut),
    );
  }
}
