import { NgOptimizedImage } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, output, viewChild } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { tap } from 'rxjs';
import { DataChanges } from '../../core/data-changes';
import { ActionsMenu } from '../../shared/actions-menu/actions-menu';
import { ConfirmDialog } from '../../shared/confirm-dialog/confirm-dialog';
import { Institution } from '../institution';
import { InstitutionsApi } from '../institutions-api';

@Component({
  selector: 'app-institutions-list',
  imports: [ActionsMenu, ConfirmDialog, NgOptimizedImage],
  templateUrl: './institutions-list.html',
  styleUrl: './institutions-list.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InstitutionsList {
  private readonly api = inject(InstitutionsApi);
  private readonly dataChanges = inject(DataChanges);
  private readonly confirmDialog = viewChild.required(ConfirmDialog);

  readonly editRequested = output<Institution>();

  protected readonly institutions = rxResource({
    params: () => this.dataChanges.institutions(),
    stream: () => this.api.list(),
  });

  protected confirmDelete(institution: Institution): void {
    this.confirmDialog().open({
      title: 'Excluir instituição?',
      message: `"${institution.name}" será excluída.`,
      confirmLabel: 'Excluir',
      runningLabel: 'Excluindo…',
      errorMessage:
        'Não foi possível excluir. Instituições usadas em métodos de pagamento não podem ser excluídas.',
      run: () => this.api.delete(institution).pipe(tap(() => this.dataChanges.institutionSaved())),
    });
  }
}
