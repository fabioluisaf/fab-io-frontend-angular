import { filterKey, nameFilter, totalAmount } from './expense';

describe('expense', () => {
  it('should sum the amounts', () => {
    expect(totalAmount([{ amount: 10.5 }, { amount: 4.5 }])).toBe(15);
    expect(totalAmount([])).toBe(0);
  });

  it('should build a trimmed name filter labelled in quotes', () => {
    expect(nameFilter('  cinema ')).toEqual({ kind: 'name', id: 'cinema', label: '“cinema”' });
  });

  it('should key a filter by kind and id', () => {
    expect(filterKey({ kind: 'category', id: 'Casa', label: 'Casa' })).toBe('category:Casa');
    expect(filterKey(nameFilter('Casa'))).toBe('name:Casa');
  });
});
