import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { LucidePlus } from '@lucide/angular';
import { tap } from 'rxjs';
import { CurrentDay } from '../../core/current-day';
import { storedChoice } from '../../core/stored-choice';
import { BottomSheet } from '../../shared/bottom-sheet/bottom-sheet';
import { ConfirmDialog } from '../../shared/confirm-dialog/confirm-dialog';
import { mediaMatches } from '../../shared/media-matches';
import { SegmentedSelector } from '../../shared/segmented-selector/segmented-selector';
import { WIDE_SCREEN_QUERY } from '../../shared/wide-screen';
import { CarForm } from '../car-form/car-form';
import { FillCard } from '../fill-card/fill-card';
import { FillDetail } from '../fill-detail/fill-detail';
import { FillEditor } from '../fill-editor';
import { FillsTable } from '../fills-table/fills-table';
import { Fill } from '../fueling';
import { FuelingApi } from '../fueling-api';
import { FuelingCharts } from '../fueling-charts/fueling-charts';
import { FUELING_PERIODS, FuelingPeriod, fillsInPeriod, fuelingSummary } from '../fueling-insights';
import { FuelingStore } from '../fueling-store';
import { FuelingSummary } from '../fueling-summary/fueling-summary';

@Component({
  selector: 'app-fueling-page',
  imports: [
    BottomSheet,
    CarForm,
    ConfirmDialog,
    FillCard,
    FillDetail,
    FillsTable,
    FuelingCharts,
    FuelingSummary,
    LucidePlus,
    SegmentedSelector,
  ],
  providers: [DatePipe],
  templateUrl: './fueling-page.html',
  styleUrl: './fueling-page.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.wide]': 'wide()' },
})
export class FuelingPage {
  private readonly api = inject(FuelingApi);
  private readonly dates = inject(DatePipe);
  private readonly today = inject(CurrentDay).date;
  private readonly confirmDialog = viewChild.required(ConfirmDialog);
  private readonly detailSheet = viewChild(BottomSheet);
  private readonly chosenPeriod = storedChoice<FuelingPeriod>(
    'abastecimentos-periodo',
    FUELING_PERIODS.map(({ value }) => value),
    '12',
  );
  private readonly selectedId = signal<string | null>(null);
  protected readonly editor = inject(FillEditor);
  protected readonly store = inject(FuelingStore);

  protected readonly wide = mediaMatches(WIDE_SCREEN_QUERY);
  protected readonly periods = FUELING_PERIODS;
  protected readonly period = this.chosenPeriod.value;
  protected readonly shown = computed(() =>
    fillsInPeriod(this.store.fills(), this.period(), this.today()),
  );
  protected readonly summary = computed(() =>
    fuelingSummary(this.store.fills(), this.shown(), this.today()),
  );
  protected readonly selected = computed<Fill | null>(() => {
    const fills = this.store.fills();
    const chosen = fills.find((fill) => fill.id === this.selectedId());

    return chosen ?? (this.wide() ? (this.shown()[0] ?? fills[0] ?? null) : null);
  });

  protected choosePeriod(period: FuelingPeriod): void {
    this.chosenPeriod.set(period);
  }

  protected select(fill: Fill): void {
    this.selectedId.set(fill.id);
    this.detailSheet()?.open();
  }

  protected edit(fill: Fill): void {
    this.detailSheet()?.close();
    this.editor.edit(fill);
  }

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
      run: () =>
        this.api.deleteFill(car.id, fill.id).pipe(
          tap(() => {
            this.detailSheet()?.close();
            this.store.fillsSaved();
          }),
        ),
    });
  }
}
