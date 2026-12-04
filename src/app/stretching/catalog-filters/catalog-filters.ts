import { booleanAttribute, ChangeDetectionStrategy, Component, input, model } from '@angular/core';
import { LucideSearch } from '@lucide/angular';
import { textValue } from '../../shared/input-value';
import { BodyArea } from '../stretch';

@Component({
  selector: 'app-catalog-filters',
  imports: [LucideSearch],
  templateUrl: './catalog-filters.html',
  styleUrl: './catalog-filters.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.compact]': 'compact()' },
})
export class CatalogFilters {
  readonly areas = input.required<readonly BodyArea[]>();
  readonly compact = input(false, { transform: booleanAttribute });
  readonly search = model('');
  readonly area = model<string | null>(null);

  protected readonly textValue = textValue;

  protected select(code: string): void {
    this.area.update((current) => (current === code ? null : code));
  }
}
