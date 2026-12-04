import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { LucideListPlus, LucidePencil } from '@lucide/angular';
import { ActionSwipe } from '../../shared/action-swipe/action-swipe';
import {
  ActionId,
  ADD_ACTION,
  EDIT_ACTION,
  StartActions,
} from '../../shared/actions-menu/item-action';
import { BottomSheet } from '../../shared/bottom-sheet/bottom-sheet';
import { AddToRoutineSheet } from '../add-to-routine-sheet/add-to-routine-sheet';
import { CatalogFilters } from '../catalog-filters/catalog-filters';
import { CatalogFilterState } from '../catalog-filters/catalog-filter-state';
import { catalogSections } from '../catalog-filters/catalog-sections';
import { StretchCard } from '../stretch-card/stretch-card';
import { StretchForm } from '../stretch-form/stretch-form';
import { StretchRow } from '../stretch-row/stretch-row';
import { Stretch } from '../stretch';
import { StretchingStore } from '../stretching-store';

const START_ACTIONS: StartActions = [EDIT_ACTION];

@Component({
  selector: 'app-catalog-page',
  imports: [
    ActionSwipe,
    AddToRoutineSheet,
    BottomSheet,
    CatalogFilters,
    LucideListPlus,
    LucidePencil,
    StretchCard,
    StretchForm,
    StretchRow,
  ],
  templateUrl: './catalog-page.html',
  styleUrl: './catalog-page.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CatalogPage {
  private readonly detailsSheet = viewChild.required<BottomSheet>('detailsSheet');
  private readonly editSheet = viewChild.required<BottomSheet>('editSheet');
  private readonly addSheet = viewChild.required(AddToRoutineSheet);
  protected readonly store = inject(StretchingStore);

  protected readonly startActions = START_ACTIONS;
  protected readonly addAction = ADD_ACTION;

  private readonly filters = inject(CatalogFilterState);
  protected readonly search = this.filters.search;
  protected readonly area = this.filters.area;
  protected readonly details = signal<Stretch | null>(null);
  protected readonly editing = signal<Stretch | null>(null);

  protected readonly areaNames = computed(
    () => new Map(this.store.areas().map((area) => [area.code, area.name])),
  );
  protected readonly sections = computed(() =>
    catalogSections(this.store.catalog(), this.store.areas(), this.search(), this.area()),
  );

  protected request(action: ActionId, stretch: Stretch): void {
    if (action === 'edit') {
      this.edit(stretch);
    } else if (action === 'add') {
      this.addSheet().open(stretch);
    }
  }

  protected openDetails(stretch: Stretch): void {
    this.details.set(stretch);
    this.detailsSheet().open();
  }

  protected editFromDetails(stretch: Stretch): void {
    this.detailsSheet().close();
    this.edit(stretch);
  }

  protected addFromDetails(stretch: Stretch): void {
    this.detailsSheet().close();
    this.addSheet().open(stretch);
  }

  protected onSaved(): void {
    this.store.catalogSaved();
    this.editSheet().close();
  }

  private edit(stretch: Stretch): void {
    this.editing.set(stretch);
    this.editSheet().open();
  }
}
