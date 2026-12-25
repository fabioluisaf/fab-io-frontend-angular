import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  linkedSignal,
  output,
} from '@angular/core';
import { formSubmission, hasErrors } from '../../shared/form-submission';
import { textValue } from '../../shared/input-value';
import { uniqueId } from '../../shared/unique-id';
import { Car, CAR_NAME_MAX, decimalText, parseDecimal } from '../fueling';
import { FuelingApi } from '../fueling-api';

type Field = 'name' | 'tank' | 'ethanol';

const MAX_TANK_LITERS = 999;

function percentText(share: number | undefined): string {
  return share === undefined ? '' : decimalText(Math.round(share * 10_000) / 100);
}

@Component({
  selector: 'app-car-form',
  templateUrl: './car-form.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CarForm {
  private readonly api = inject(FuelingApi);

  readonly car = input<Car | null>(null);
  readonly saved = output<Car>();

  protected readonly id = uniqueId('carro');
  protected readonly nameMax = CAR_NAME_MAX;
  protected readonly textValue = textValue;
  protected readonly submission = formSubmission({ releaseOnSuccess: true });

  protected readonly name = linkedSignal(() => this.car()?.name ?? '');
  protected readonly tank = linkedSignal(() => decimalText(this.car()?.tankLiters));
  protected readonly ethanol = linkedSignal(() => percentText(this.car()?.initialEthanolShare));

  private readonly tankLiters = computed(() => parseDecimal(this.tank()));
  private readonly ethanolPercent = computed(() => parseDecimal(this.ethanol()));
  private readonly errors = computed<Record<Field, string | null>>(() => {
    const tank = this.tankLiters();
    const percent = this.ethanolPercent();
    return {
      name: this.name().trim() ? null : 'Informe o nome',
      tank: tank !== null && tank > 0 && tank <= MAX_TANK_LITERS ? null : 'Informe os litros',
      ethanol: percent !== null && percent <= 100 ? null : 'De 0 a 100',
    };
  });

  protected errorFor(field: Field): string | null {
    return this.submission.submitted() ? this.errors()[field] : null;
  }

  protected save(event: Event): void {
    this.submission.start(event);
    if (hasErrors(this.errors())) {
      this.submission.focusFirstError();
      return;
    }
    const changes = {
      name: this.name().trim(),
      tankLiters: this.tankLiters() ?? 0,
      initialEthanolShare: Math.round((this.ethanolPercent() ?? 0) * 100) / 10_000,
    };
    const editing = this.car();
    this.submission.send(
      editing ? this.api.updateCar(editing.id, changes) : this.api.createCar(changes),
      (car) => this.saved.emit(car),
    );
  }
}
