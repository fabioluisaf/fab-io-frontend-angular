import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, output, viewChild } from '@angular/core';
import { tap } from 'rxjs';
import { ActionsMenu } from '../../shared/actions-menu/actions-menu';
import { ConfirmDialog } from '../../shared/confirm-dialog/confirm-dialog';
import { Car } from '../fueling';
import { FuelingApi } from '../fueling-api';
import { FuelingStore } from '../fueling-store';

@Component({
  selector: 'app-cars-list',
  imports: [ActionsMenu, ConfirmDialog, DecimalPipe],
  templateUrl: './cars-list.html',
  styleUrl: './cars-list.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CarsList {
  private readonly api = inject(FuelingApi);
  private readonly confirmDialog = viewChild.required(ConfirmDialog);
  protected readonly store = inject(FuelingStore);

  readonly editRequested = output<Car>();

  protected confirmDelete(car: Car): void {
    this.confirmDialog().open({
      title: 'Excluir carro?',
      message: `"${car.name}" e todos os abastecimentos dele serão excluídos.`,
      confirmLabel: 'Excluir',
      runningLabel: 'Excluindo…',
      errorMessage: 'Não foi possível excluir o carro. Tente novamente.',
      run: () => this.api.deleteCar(car.id).pipe(tap(() => this.store.carsSaved())),
    });
  }
}
