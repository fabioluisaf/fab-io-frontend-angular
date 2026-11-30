import { Recurring } from '../recurring';

export function buildRecurring(overrides: Partial<Recurring> = {}): Recurring {
  return {
    id: 'internet',
    name: 'Internet',
    amount: 99.9,
    estimated: false,
    category: 'Casa',
    paymentMethodId: 'pix',
    paymentType: 'PIX',
    institution: { id: 'nu', name: 'Nubank', iconUrl: null, color: null },
    description: null,
    frequency: 'MENSAL',
    interval: 1,
    weekdays: [],
    start: '2026-11-05',
    end: null,
    automatic: true,
    nextDate: '2026-12-05',
    pending: 0,
    increase: null,
    group: null,
    ...overrides,
  };
}
