import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { ControlBarState } from '../../control-bar/control-bar-state';
import { BottomSheet } from '../../shared/bottom-sheet/bottom-sheet';
import { FillEditor, FillRequest } from '../fill-editor';
import { FillForm } from '../fill-form/fill-form';

@Component({
  selector: 'app-fill-sheet',
  imports: [BottomSheet, FillForm],
  templateUrl: './fill-sheet.html',
  styleUrl: './fill-sheet.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FillSheet {
  private readonly controlBar = inject(ControlBarState);
  private readonly editor = inject(FillEditor);
  private readonly sheet = viewChild.required(BottomSheet);

  protected readonly request = signal<FillRequest | null>(null);
  protected readonly title = computed(() =>
    this.request()?.fill ? 'Editar abastecimento' : 'Novo abastecimento',
  );

  constructor() {
    effect(() => {
      const pending = this.editor.request();
      if (!pending) {
        return;
      }
      untracked(() => {
        this.editor.consume();
        this.request.set(pending);
        this.sheet().open();
        this.controlBar.hide();
      });
    });
    inject(DestroyRef).onDestroy(() => {
      if (this.request()) {
        this.controlBar.show();
      }
    });
  }

  protected onClosed(): void {
    this.request.set(null);
    this.controlBar.show();
  }
}
