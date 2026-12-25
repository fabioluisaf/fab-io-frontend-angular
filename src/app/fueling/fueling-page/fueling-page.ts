import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, viewChild } from '@angular/core';
import { LucidePlus } from '@lucide/angular';
import { tap } from 'rxjs';
import { ConfirmDialog } from '../../shared/confirm-dialog/confirm-dialog';
import { mediaMatches } from '../../shared/media-matches';
import { WIDE_SCREEN_QUERY } from '../../shared/wide-screen';
import { CarForm } from '../car-form/car-form';
import { FillCard } from '../fill-card/fill-card';
import { FillEditor } from '../fill-editor';
import { FillsTable } from '../fills-table/fills-table';
import { Fill } from '../fueling';
import { FuelingApi } from '../fueling-api';
import { FuelingStore } from '../fueling-store';

@Component({
  selector: 'app-fueling-page',
  imports: [CarForm, ConfirmDialog, FillCard, FillsTable, LucidePlus],
  providers: [DatePipe],
  templateUrl: './fueling-page.html',
  styleUrl: './fueling-page.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.wide]': 'wide()' },
})
export class FuelingPage {
  private readonly api = inject(FuelingApi);
  private readonly dates = inject(DatePipe);
  private readonly confirmDialog = viewChild.required(ConfirmDialog);
  protected readonly editor = inject(FillEditor);
  protected readonly store = inject(FuelingStore);

  protected readonly wide = mediaMatches(WIDE_SCREEN_QUERY);

  protected confirmDelete(fill: Fill): void {
    const car = this.store.car();
    if (!car) {
      return;
    }
    this.confirmDialog().open({
      title: 'Excluir abastecimento?',
      message: `O abastecimento de ${this.dates.transform(fill.date, 'dd/MM/y')} será excluído.`,
      confirmLabel: 'Excluir',
      runningLabel: 'Excluindo…',
      errorMessage: 'Não foi possível excluir o abastecimento. Tente novamente.',
      run: () => this.api.deleteFill(car.id, fill.id).pipe(tap(() => this.store.fillsSaved())),
    });
  }
}
