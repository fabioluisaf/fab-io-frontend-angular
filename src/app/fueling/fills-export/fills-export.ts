import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { LucideDownload } from '@lucide/angular';
import { todayIsoDate } from '../../shared/iso-date';
import { saveFile } from '../../shared/save-file';
import { fillsCsv } from '../fueling-csv';
import { FuelingStore } from '../fueling-store';

@Component({
  selector: 'app-fills-export',
  imports: [LucideDownload],
  templateUrl: './fills-export.html',
  styleUrl: './fills-export.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FillsExport {
  protected readonly store = inject(FuelingStore);

  protected download(): void {
    const car = this.store.car();
    if (!car) {
      return;
    }
    const name = car.name
      .normalize('NFD')
      .replace(/[^\w\s-]/g, '')
      .trim()
      .replace(/\s+/g, '-')
      .toLowerCase();

    saveFile(
      new Blob([fillsCsv(this.store.fills())], { type: 'text/csv;charset=utf-8' }),
      `abastecimentos-${name || 'carro'}-${todayIsoDate()}.csv`,
    );
  }
}
