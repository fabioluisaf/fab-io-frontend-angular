import {
  currentInvoice,
  expectedOpenInvoice,
  Invoice,
  invoicePurchaseDates,
  invoiceStatus,
} from './invoice';

function invoice(id: string, closingDate: string, dueDate: string): Invoice {
  return { id, closingDate, dueDate, total: 0, planned: 0 };
}

describe('invoice', () => {
  const november = invoice('nov', '2026-11-14', '2026-11-21');
  const december = invoice('dez', '2026-12-14', '2026-12-21');

  it('should tell whether an invoice is still open, already closed or past its due date', () => {
    expect(invoiceStatus(december, '2026-12-13')).toBe('open');
    expect(invoiceStatus(december, '2026-12-14')).toBe('closed');
    expect(invoiceStatus(december, '2026-12-21')).toBe('closed');
    expect(invoiceStatus(december, '2026-12-22')).toBe('past');
  });

  it('should pick the first invoice still open, or the last one when all are closed', () => {
    expect(currentInvoice([november, december], '2026-11-20')?.id).toBe('dez');
    expect(currentInvoice([november, december], '2026-11-14')?.id).toBe('dez');
    expect(currentInvoice([november, december], '2026-11-10')?.id).toBe('nov');
    expect(currentInvoice([november, december], '2027-01-01')?.id).toBe('dez');
    expect(currentInvoice([], '2027-01-01')).toBeNull();
  });

  it('should cover from one closing day until the day before the next one', () => {
    const dates = (closingDay: number | null, closingDate: string) =>
      invoicePurchaseDates({ closingDate }, { closingDay });

    expect(dates(14, '2026-12-14')).toEqual({ from: '2026-11-14', to: '2026-12-13' });
    expect(dates(1, '2027-01-01')).toEqual({ from: '2026-12-01', to: '2026-12-31' });
    expect(dates(31, '2027-02-28')).toEqual({ from: '2027-01-31', to: '2027-02-27' });
    expect(dates(31, '2027-03-31')).toEqual({ from: '2027-02-28', to: '2027-03-30' });
    expect(dates(null, '2026-12-14')).toBeNull();
  });

  it('should work out the open invoice from the card days', () => {
    const dates = (closingDay: number, dueDay: number, today: string) => {
      const open = expectedOpenInvoice({ closingDay, dueDay }, today);
      return [open?.closingDate, open?.dueDate];
    };

    expect(dates(14, 20, '2026-12-13')).toEqual(['2026-12-14', '2026-12-20']);
    expect(dates(14, 20, '2026-12-14')).toEqual(['2027-01-14', '2027-01-20']);
    expect(dates(28, 5, '2026-12-20')).toEqual(['2026-12-28', '2027-01-05']);
    expect(dates(31, 7, '2027-02-10')).toEqual(['2027-02-28', '2027-03-07']);
    expect(expectedOpenInvoice({ closingDay: null, dueDay: null }, '2026-12-13')).toBeNull();
  });
});
