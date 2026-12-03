import { daysBetween } from './iso-date';

export const TODAY_LABEL = 'É hoje';

export function lateLabel(date: string, today: string): string | null {
  const days = daysBetween(date, today);
  if (days <= 0) {
    return null;
  }
  return days === 1 ? 'Atrasado 1 dia' : `Atrasado ${days} dias`;
}
