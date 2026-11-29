import { Observable } from 'rxjs';
import { ConfirmRequest } from '../shared/confirm-dialog/confirm-dialog';
import { Expense } from './expense';

export function deleteConfirmation(
  { name, installment }: Expense,
  run: () => Observable<unknown>,
): ConfirmRequest {
  return {
    title: 'Excluir gasto?',
    message: installment
      ? `"${name}" e as ${installment.count} parcelas da compra serão excluídos.`
      : `"${name}" será excluído.`,
    confirmLabel: 'Excluir',
    runningLabel: 'Excluindo…',
    errorMessage: 'Não foi possível excluir o gasto. Tente novamente.',
    run,
  };
}
