import { defer, EMPTY } from 'rxjs';
import { ConfirmRequest } from '../shared/confirm-dialog/confirm-dialog';

export function discardConfirmation(discard: () => void): ConfirmRequest {
  return {
    title: 'Descartar alterações?',
    message: 'O que você mudou ainda não foi salvo.',
    confirmLabel: 'Descartar',
    runningLabel: 'Descartando…',
    errorMessage: 'Não foi possível descartar.',
    run: () =>
      defer(() => {
        discard();
        return EMPTY;
      }),
  };
}
