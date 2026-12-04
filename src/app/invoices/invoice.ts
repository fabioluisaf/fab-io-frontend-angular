import { addDays, addMonths, dayInMonth } from '../shared/iso-date';

export type InvoiceStatus = 'open' | 'closed' | 'past';

export interface Invoice {
  id: string;
  closingDate: string;
  dueDate: string;
  total: number;
  planned: number;
}

export function invoiceStatus(invoice: Invoice, today: string): InvoiceStatus {
  if (today < invoice.closingDate) {
    return 'open';
  }
  return today <= invoice.dueDate ? 'closed' : 'past';
}

export function currentInvoice(invoices: readonly Invoice[], today: string): Invoice | null {
  return invoices.find((invoice) => invoice.closingDate > today) ?? invoices.at(-1) ?? null;
}

export function invoicePurchaseDates(
  { closingDate }: Pick<Invoice, 'closingDate'>,
  { closingDay }: { closingDay: number | null },
): { from: string; to: string } | null {
  if (closingDay === null) {
    return null;
  }
  const month = closingDate.slice(0, 7);
  return {
    from: dayInMonth(addMonths(month, -1), closingDay),
    to: addDays(dayInMonth(month, closingDay), -1),
  };
}

export function expectedOpenInvoice(
  card: { closingDay: number | null; dueDay: number | null },
  today: string,
): Invoice | null {
  const { closingDay, dueDay } = card;
  if (closingDay === null || dueDay === null) {
    return null;
  }
  const month = today.slice(0, 7);
  const thisMonth = dayInMonth(month, closingDay);
  const closingDate = today < thisMonth ? thisMonth : dayInMonth(addMonths(month, 1), closingDay);
  const closingMonth = closingDate.slice(0, 7);
  const sameMonth = dayInMonth(closingMonth, dueDay);
  const dueDate =
    sameMonth > closingDate ? sameMonth : dayInMonth(addMonths(closingMonth, 1), dueDay);
  return { id: '', closingDate, dueDate, total: 0, planned: 0 };
}

export function openInvoiceOf(
  card: { closingDay: number | null; dueDay: number | null },
  invoices: readonly Invoice[],
  today: string,
): Invoice | null {
  const expected = expectedOpenInvoice(card, today);
  if (!expected) {
    return null;
  }
  const month = expected.closingDate.slice(0, 7);
  return invoices.find(({ closingDate }) => closingDate.startsWith(month)) ?? expected;
}
