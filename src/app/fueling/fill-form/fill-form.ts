import { CurrencyPipe, DecimalPipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  linkedSignal,
  output,
} from '@angular/core';
import { DateField } from '../../shared/date-field/date-field';
import { formSubmission, hasErrors } from '../../shared/form-submission';
import { textValue } from '../../shared/input-value';
import { todayIsoDate } from '../../shared/iso-date';
import { uniqueId } from '../../shared/unique-id';
import {
  decimalText,
  draftLiters,
  draftTotal,
  Fill,
  FillDraft,
  fillErrors,
  FillField,
  parseDecimal,
  toFillChanges,
} from '../fueling';
import { FuelingApi } from '../fueling-api';
import { FuelingStore } from '../fueling-store';

function amount(text: string): number | null {
  return text.trim() ? parseDecimal(text) : 0;
}

@Component({
  selector: 'app-fill-form',
  imports: [CurrencyPipe, DecimalPipe, DateField],
  templateUrl: './fill-form.html',
  styleUrl: './fill-form.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FillForm {
  private readonly api = inject(FuelingApi);
  private readonly store = inject(FuelingStore);

  readonly fill = input<Fill | null>(null);
  readonly saved = output<void>();

  protected readonly id = uniqueId('abastecimento');
  protected readonly textValue = textValue;
  protected readonly submission = formSubmission();

  private readonly others = computed(() =>
    this.store.fills().filter((other) => other.id !== this.fill()?.id),
  );
  private readonly priceSource = computed(() => this.fill() ?? this.store.fills()[0] ?? null);

  protected readonly date = linkedSignal(() => this.fill()?.date ?? todayIsoDate());
  protected readonly odometer = linkedSignal(() => decimalText(this.fill()?.odometer));
  protected readonly fuels = [
    {
      field: 'gasoline',
      label: 'Gasolina',
      price: linkedSignal(() => decimalText(this.priceSource()?.gasolinePrice || null)),
      liters: linkedSignal(() => decimalText(this.fill()?.gasolineLiters || null)),
    },
    {
      field: 'ethanol',
      label: 'Álcool',
      price: linkedSignal(() => decimalText(this.priceSource()?.ethanolPrice || null)),
      liters: linkedSignal(() => decimalText(this.fill()?.ethanolLiters || null)),
    },
  ] as const;

  protected readonly odometerHint = computed(() => {
    const latest = this.others()[0];
    return latest ? `Último: ${latest.odometer}` : 'Ex.: 54321';
  });

  private readonly draft = computed<FillDraft>(() => {
    const [gasoline, ethanol] = this.fuels;
    return {
      date: this.date(),
      odometer: parseDecimal(this.odometer()),
      gasolinePrice: amount(gasoline.price()),
      gasolineLiters: amount(gasoline.liters()),
      ethanolPrice: amount(ethanol.price()),
      ethanolLiters: amount(ethanol.liters()),
    };
  });
  private readonly errors = computed(() => {
    const car = this.store.car();
    return car ? fillErrors(this.draft(), car, this.others()) : null;
  });

  protected readonly total = computed(() => draftTotal(this.draft()));
  protected readonly liters = computed(() => draftLiters(this.draft()));

  protected errorFor(field: FillField): string | null {
    return this.submission.submitted() ? (this.errors()?.[field] ?? null) : null;
  }

  protected save(event: Event): void {
    this.submission.start(event);
    const car = this.store.car();
    const errors = this.errors();
    if (!car || !errors || hasErrors(errors)) {
      this.submission.focusFirstError();
      return;
    }
    const changes = toFillChanges(this.draft());
    const editing = this.fill();
    this.submission.send(
      editing
        ? this.api.updateFill(car.id, editing.id, changes)
        : this.api.createFill(car.id, changes),
      () => {
        this.store.fillsSaved();
        this.saved.emit();
      },
    );
  }
}
