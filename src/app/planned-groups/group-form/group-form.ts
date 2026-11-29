import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  input,
  linkedSignal,
  output,
} from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { LucideCopy, LucidePlus, LucideTrash2 } from '@lucide/angular';
import { ExpensesApi } from '../../expenses/expenses-api';
import { centsFormatter, centsFromInput, moveCaretToEnd, toCents } from '../../shared/amount-input';
import { PlannedGroup, PlannedGroupItem } from '../planned-group';
import { PlannedGroupsApi } from '../planned-groups-api';
import { valueOr } from '../../shared/resource-value';
import { uniqueId } from '../../shared/unique-id';
import { textValue } from '../../shared/input-value';
import { formSubmission, hasErrors, MAX_TEXT_LENGTH } from '../../shared/form-submission';

interface DraftItem {
  key: number;
  name: string;
  amountCents: number;
  category: string;
  description: string;
}

interface ItemErrors {
  name: string | null;
  amount: string | null;
  category: string | null;
}

type ItemField = keyof Omit<DraftItem, 'key'>;

let nextKey = 0;

function toDraft(item: PlannedGroupItem): DraftItem {
  return {
    key: nextKey++,
    name: item.name,
    amountCents: toCents(item.amount),
    category: item.category,
    description: item.description ?? '',
  };
}

function emptyItem(): DraftItem {
  return { key: nextKey++, name: '', amountCents: 0, category: '', description: '' };
}

@Component({
  selector: 'app-group-form',
  imports: [LucideCopy, LucidePlus, LucideTrash2],
  templateUrl: './group-form.html',
  styleUrl: './group-form.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GroupForm {
  protected readonly textValue = textValue;
  private readonly api = inject(PlannedGroupsApi);
  private readonly expensesApi = inject(ExpensesApi);
  private readonly injector = inject(Injector);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected readonly formatCents = centsFormatter();

  readonly group = input<PlannedGroup | null>(null);
  readonly saved = output<void>();

  protected readonly id = uniqueId('grupo');
  protected readonly maxTextLength = MAX_TEXT_LENGTH;
  protected readonly editing = computed(() => this.group() !== null);

  private readonly categories = rxResource({ stream: () => this.expensesApi.listCategories() });
  protected readonly categoryOptions = computed(() => valueOr(this.categories, []));

  protected readonly name = linkedSignal(() => this.group()?.name ?? '');
  protected readonly items = linkedSignal<DraftItem[]>(() => {
    const group = this.group();
    return group ? group.items.map(toDraft) : [emptyItem()];
  });
  protected readonly submission = formSubmission();

  protected readonly totalText = computed(() =>
    this.formatCents(this.items().reduce((sum, { amountCents }) => sum + amountCents, 0)),
  );
  protected readonly nameError = computed(() =>
    this.name().trim() ? null : 'Informe o nome do grupo.',
  );
  protected readonly itemErrors = computed<ItemErrors[]>(() =>
    this.items().map((item) => ({
      name: item.name.trim() ? null : 'Informe o nome do gasto.',
      amount: item.amountCents === 0 ? 'Informe o valor.' : null,
      category: item.category.trim() ? null : 'Informe a categoria.',
    })),
  );
  private readonly invalid = computed(
    () => !!this.nameError() || this.itemErrors().some(hasErrors),
  );

  protected errorFor(index: number, field: keyof ItemErrors): string | null {
    return this.submission.submitted() ? (this.itemErrors()[index]?.[field] ?? null) : null;
  }

  protected itemError(index: number): string | null {
    return (
      this.errorFor(index, 'name') ??
      this.errorFor(index, 'amount') ??
      this.errorFor(index, 'category')
    );
  }

  protected updateItem(index: number, field: ItemField, value: string | number): void {
    this.items.update((items) =>
      items.map((item, position) => (position === index ? { ...item, [field]: value } : item)),
    );
  }

  protected onAmountInput(index: number, event: Event): void {
    const input = event.target as HTMLInputElement;
    const cents = centsFromInput(input.value);
    this.updateItem(index, 'amountCents', cents);
    input.value = this.formatCents(cents);
  }

  protected readonly moveCaretToEnd = moveCaretToEnd;

  protected addItem(): void {
    this.items.update((items) => [...items, emptyItem()]);
    this.focusItemName(this.items().length - 1);
  }

  protected duplicateItem(index: number): void {
    this.items.update((items) => [
      ...items.slice(0, index + 1),
      { ...items[index], key: nextKey++ },
      ...items.slice(index + 1),
    ]);
    this.focusItemName(index + 1);
  }

  protected removeItem(index: number): void {
    this.items.update((items) => items.filter((_, position) => position !== index));
  }

  private focusItemName(index: number): void {
    afterNextRender(
      () => this.host.querySelectorAll<HTMLInputElement>('.item-name')[index]?.focus(),
      { injector: this.injector },
    );
  }

  protected save(event: Event): void {
    this.submission.start(event);
    if (this.invalid()) {
      this.submission.focusFirstError();
      return;
    }
    const changes = {
      name: this.name().trim(),
      items: this.items().map((item) => ({
        name: item.name.trim(),
        amount: item.amountCents / 100,
        category: item.category.trim(),
        description: item.description.trim() || null,
      })),
    };
    const editing = this.group();
    this.submission.send(
      editing ? this.api.update(editing.id, changes) : this.api.create(changes),
      () => this.saved.emit(),
    );
  }
}
