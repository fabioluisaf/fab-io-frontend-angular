import { addMonths, dayInMonth, daysBetween } from './iso-date';

const UNITS_SHOWN = 2;
const UNITS = [
  { one: 'ano', many: 'anos' },
  { one: 'mês', many: 'meses' },
  { one: 'semana', many: 'semanas' },
  { one: 'dia', many: 'dias' },
];
const WHOLE_WEEKS = UNITS.slice(0, 3);
const WHOLE_MONTHS = UNITS.slice(0, 2);

export function dayDistance(date: string, today: string): string {
  const days = daysBetween(today, date);
  if (days === 0) {
    return 'Hoje';
  }
  if (days === 1) {
    return 'Amanhã';
  }
  if (days === -1) {
    return 'Ontem';
  }
  return days > 0 ? `Em ${span(today, date)}` : `Há ${span(date, today)}`;
}

export function weekDistance(start: string, currentStart: string): string {
  const days = daysBetween(currentStart, start);
  if (days === 0) {
    return 'Esta semana';
  }
  if (days === 7) {
    return 'Próxima semana';
  }
  if (days === -7) {
    return 'Semana passada';
  }
  return days > 0
    ? `Em ${span(currentStart, start, WHOLE_WEEKS)}`
    : `Há ${span(start, currentStart, WHOLE_WEEKS)}`;
}

export function monthDistance(month: string, currentMonth: string): string {
  const from = `${currentMonth}-01`;
  const to = `${month}-01`;
  if (to === from) {
    return 'Este mês';
  }
  if (month === addMonths(currentMonth, 1)) {
    return 'Próximo mês';
  }
  if (month === addMonths(currentMonth, -1)) {
    return 'Mês passado';
  }
  return to > from ? `Em ${span(from, to, WHOLE_MONTHS)}` : `Há ${span(to, from, WHOLE_MONTHS)}`;
}

export function yearDistance(year: string, currentYear: string): string {
  const years = Number(year) - Number(currentYear);
  if (years === 0) {
    return 'Este ano';
  }
  if (years === 1) {
    return 'Próximo ano';
  }
  if (years === -1) {
    return 'Ano passado';
  }
  return years > 0 ? `Em ${years} anos` : `Há ${-years} anos`;
}

function span(from: string, to: string, units = UNITS): string {
  const months = wholeMonths(from, to);
  const days = daysBetween(monthsAfter(from, months), to);
  return [Math.floor(months / 12), months % 12, Math.floor(days / 7), days % 7]
    .slice(0, units.length)
    .map((count, index) => ({ count, unit: units[index] }))
    .filter(({ count }) => count > 0)
    .slice(0, UNITS_SHOWN)
    .map(({ count, unit }) => `${count} ${count === 1 ? unit.one : unit.many}`)
    .join(' e ');
}

function wholeMonths(from: string, to: string): number {
  const [fromYear, fromMonth] = from.split('-').map(Number);
  const [toYear, toMonth] = to.split('-').map(Number);
  const months = (toYear - fromYear) * 12 + toMonth - fromMonth;
  return monthsAfter(from, months) > to ? months - 1 : months;
}

function monthsAfter(date: string, months: number): string {
  return dayInMonth(addMonths(date.slice(0, 7), months), Number(date.slice(8)));
}
