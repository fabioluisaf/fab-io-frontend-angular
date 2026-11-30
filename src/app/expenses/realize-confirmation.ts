import { formatDate } from '@angular/common';
import { Observable } from 'rxjs';
import { ConfirmRequest } from '../shared/confirm-dialog/confirm-dialog';
import { Expense } from './expense';

export function realizeConfirmation(
  expense: Expense,
  locale: string,
  run: () => Observable<unknown>,
): ConfirmRequest {
  return {
    title: 'Realizar gasto?',
    message: realizeMessage(expense, locale),
    confirmLabel: 'Realizar',
    runningLabel: 'Realizando…',
    errorMessage: 'Não foi possível realizar o gasto. Tente novamente.',
    tone: 'success',
    run,
  };
}

function realizeMessage({ name, date, installment }: Expense, locale: string): string {
  if (installment) {
    const todaySuffix = date ? '' : ', com a data de hoje';
    return `"${name}" e as ${installment.count} parcelas da compra serão marcados como realizados${todaySuffix}.`;
  }
  if (!date) {
    return `"${name}" será marcado como realizado com a data de hoje.`;
  }
  const formattedDate = formatDate(`${date}T00:00`, 'dd/MM/y', locale);
  return `"${name}" será marcado como realizado em ${formattedDate}.`;
}
