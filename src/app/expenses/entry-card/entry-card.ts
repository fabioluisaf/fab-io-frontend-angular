import { CurrencyPipe, DOCUMENT, NgOptimizedImage } from '@angular/common';
import {
  afterNextRender,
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
import { LucideChevronDown, LucideRepeat, LucideZap } from '@lucide/angular';
import { Institution } from '../../payment-methods/institution';
import {
  PAYMENT_TYPE_LABELS,
  paymentColorOf,
  PaymentType,
} from '../../payment-methods/payment-type';
import { ActionSwipe } from '../../shared/action-swipe/action-swipe';
import { ActionsMenu } from '../../shared/actions-menu/actions-menu';
import { ActionId, ItemAction, StartActions } from '../../shared/actions-menu/item-action';
import { checkedValue } from '../../shared/input-value';

export interface EntryCardItem {
  name: string;
  description: string | null;
  institution: Institution;
  paymentType: PaymentType;
}

export interface EntryTag {
  label: string;
  icon?: 'automatic' | 'recurring';
  imageUrl?: string | null;
  warning?: boolean;
}

export const AUTOMATIC_TAG: EntryTag = { label: 'Automático', icon: 'automatic' };
export const RECURRING_TAG: EntryTag = { label: 'Recorrente', icon: 'recurring' };

export function paymentTag({
  institution,
  paymentType,
}: Pick<EntryCardItem, 'institution' | 'paymentType'>): EntryTag {
  return {
    label: `${institution.name} · ${PAYMENT_TYPE_LABELS[paymentType]}`,
    imageUrl: institution.iconUrl,
  };
}

function isCut(element: HTMLElement | null): boolean {
  return !!element && element.scrollWidth > element.clientWidth;
}

@Component({
  selector: 'app-entry-card',
  imports: [
    ActionsMenu,
    ActionSwipe,
    CurrencyPipe,
    LucideChevronDown,
    LucideRepeat,
    LucideZap,
    NgOptimizedImage,
  ],
  templateUrl: './entry-card.html',
  styleUrl: './entry-card.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.planned]': 'planned()',
    '[class.attention]': 'attention()',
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
  readonly detailsId = input<string | null>(null);
  readonly expanded = model(false);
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
  private readonly textCut = signal(false);
  protected readonly paymentColor = computed(() => paymentColorOf(this.entry().paymentType));
  protected readonly expandable = computed(
    () => this.expanded() || this.textCut() || this.detailsId() !== null,
  );

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      this.measureText();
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
      isCut(element.querySelector('.name')) || isCut(element.querySelector('.description')),
    );
  }
}
