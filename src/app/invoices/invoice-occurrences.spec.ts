import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { PaymentMethod } from '../payment-methods/payment-method';
import { PendingDate, Recurring } from '../recurring/recurring';
import { RecurringApi } from '../recurring/recurring-api';
import { RecurringStore } from '../recurring/recurring-store';
import { buildRecurring } from '../recurring/testing/recurring-builder';
import { Invoice } from './invoice';
import { invoiceOccurrences, pendingRange } from './invoice-occurrences';

function invoice(closingDate: string, overrides: Partial<Invoice> = {}): Invoice {
  return { id: closingDate, closingDate, dueDate: closingDate, total: 0, planned: 0, ...overrides };
}

describe('invoice occurrences', () => {
  describe('pendingRange', () => {
    it('should cover the purchases from the first to the last invoice', () => {
      expect(
        pendingRange({ closingDay: 10 }, [invoice('2026-11-10'), invoice('2027-02-10')]),
      ).toEqual({ from: '2026-10-10', to: '2027-02-09' });
    });

    it('should go back at most 108 months from the last invoice', () => {
      expect(
        pendingRange({ closingDay: 10 }, [invoice('2010-01-10'), invoice('2026-12-10')]),
      ).toEqual({ from: '2017-12-01', to: '2026-12-09' });
    });

    it('should have no range without invoices or closing day', () => {
      expect(pendingRange({ closingDay: 10 }, [])).toBeNull();
      expect(pendingRange({ closingDay: null }, [invoice('2026-11-10')])).toBeNull();
    });
  });

  describe('invoiceOccurrences', () => {
    const card = { id: 'roxinho', closingDay: 10 } as PaymentMethod;
    const november = invoice('2026-11-10', { total: 100, planned: 20 });
    const december = invoice('2026-12-10');

    function setup(recurring: Recurring[], pending: PendingDate[]) {
      const listPending = vi.fn(() => of(pending));
      TestBed.configureTestingModule({
        providers: [
          { provide: RecurringApi, useValue: { listPending } },
          {
            provide: RecurringStore,
            useValue: { recurring: signal(recurring), failed: signal(false), reload: vi.fn() },
          },
        ],
      });
      const selected = signal<Invoice | null>(november);
      const occurrences = TestBed.runInInjectionContext(() =>
        invoiceOccurrences(
          () => card,
          () => [november, december],
          selected,
        ),
      );
      TestBed.tick();
      return { occurrences, selected, listPending };
    }

    it('should list the pending of this card within the selected invoice purchases', () => {
      const { occurrences, selected, listPending } = setup(
        [
          buildRecurring({ id: 'netflix', paymentMethodId: 'roxinho', amount: 40 }),
          buildRecurring({ id: 'luz', paymentMethodId: 'pix', amount: 90 }),
        ],
        [
          { recurringId: 'netflix', date: '2026-10-15', automatic: true },
          { recurringId: 'luz', date: '2026-10-20', automatic: true },
          { recurringId: 'netflix', date: '2026-11-15', automatic: true },
        ],
      );

      expect(listPending).toHaveBeenCalledWith('2026-10-10', '2026-12-09');
      expect(occurrences.items().map(({ recurring, date }) => `${recurring.id} ${date}`)).toEqual([
        'netflix 2026-10-15',
      ]);

      selected.set(december);
      expect(occurrences.items().map(({ date }) => date)).toEqual(['2026-11-15']);

      selected.set(null);
      expect(occurrences.items()).toEqual([]);
    });

    it('should add the pending recurring to the invoice total and flag estimates', () => {
      const { occurrences } = setup(
        [
          buildRecurring({
            id: 'netflix',
            paymentMethodId: 'roxinho',
            amount: 40,
            estimated: true,
          }),
        ],
        [{ recurringId: 'netflix', date: '2026-10-15', automatic: true }],
      );

      expect(occurrences.planOf(november)).toEqual({ total: 160, estimated: true });
      expect(occurrences.planOf(december)).toEqual({ total: 0, estimated: false });
    });
  });
});
