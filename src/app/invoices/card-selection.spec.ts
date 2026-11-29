import { signal } from '@angular/core';
import { PaymentMethod } from '../payment-methods/payment-method';
import { cardSelection } from './card-selection';

function method(id: string, usageCount: number, changes: Partial<PaymentMethod> = {}) {
  return {
    id,
    name: `Cartão ${id}`,
    paymentType: 'CREDITO',
    institution: { id: 'nu', name: 'Nubank', iconUrl: null, color: null },
    closingDay: 1,
    dueDay: 8,
    usageCount,
    ...changes,
  } satisfies PaymentMethod;
}

describe('cardSelection', () => {
  it('should offer only credit cards, starting with the most used one', () => {
    const { cards, options, card } = cardSelection(() => [
      method('a', 1),
      method('pix', 9, { paymentType: 'PIX' }),
      method('b', 5),
    ]);

    expect(cards().map(({ id }) => id)).toEqual(['b', 'a']);
    expect(options()[0]).toEqual({ value: 'b', label: 'Cartão b' });
    expect(card()?.id).toBe('b');
  });

  it('should keep the chosen card while it exists', () => {
    const methods = signal([method('a', 1), method('b', 5)]);
    const { cardId, card } = cardSelection(methods);

    cardId.set('a');
    methods.set([method('a', 1), method('c', 7)]);
    expect(card()?.id).toBe('a');

    methods.set([method('c', 7)]);
    expect(card()?.id).toBe('c');

    methods.set([]);
    expect(card()).toBeNull();
  });
});
