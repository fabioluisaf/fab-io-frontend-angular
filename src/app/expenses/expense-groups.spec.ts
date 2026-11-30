import { buildExpense } from './testing/expense-builder';
import {
  categoriesOf,
  entryTotals,
  expenseSection,
  expenseSections,
  filterEntries,
  isFiltering,
  NO_ENTRY_FILTER,
} from './expense-groups';

const installment = { number: 2, count: 10, purchaseId: 'compra', purchaseAmount: 3000 };

const expenses = [
  buildExpense({ id: 'a', name: 'Mercado', date: '2026-11-10', category: 'Casa' }),
  buildExpense({ id: 'b', name: 'Geladeira', date: '2026-08-02', installment, category: 'Casa' }),
  buildExpense({ id: 'c', name: 'Viagem', date: null, realized: false, category: 'Lazer' }),
  buildExpense({ id: 'd', name: 'Açaí', date: '2026-11-12', realized: false, category: 'Comida' }),
  buildExpense({ id: 'e', name: 'Padaria', date: '2026-11-10', category: 'Comida' }),
];

describe('expense groups', () => {
  it('should split installments, undated planned, planned oldest first and realized newest first', () => {
    const sections = expenseSections([
      ...expenses,
      buildExpense({ id: 'f', name: 'Show', date: '2026-11-05', realized: false, amount: 50 }),
    ]);

    expect(
      sections.map(({ title, groups }) => [
        title,
        ...groups.map(({ date, expenses }) => [date, ...expenses.map(({ id }) => id)]),
      ]),
    ).toEqual([
      ['Parcelas', [null, 'b']],
      ['Planejados sem data', [null, 'c']],
      ['Planejados com data', ['2026-11-05', 'f'], ['2026-11-12', 'd']],
      ['Realizados', ['2026-11-10', 'a', 'e']],
    ]);
    expect(sections.map(({ count }) => count)).toEqual([1, 1, 2, 2]);
    expect(sections[2].total).toBeCloseTo(173.45);
    expect(sections[3].total).toBeCloseTo(246.9);
  });

  it('should leave out the sections without expenses', () => {
    expect(expenseSections([])).toEqual([]);
    expect(expenseSection('vazia', 'Vazia', [])).toEqual([]);
  });

  it('should filter by name ignoring case and accents and by categories', () => {
    const ids = (filter: Parameters<typeof filterEntries>[1]) =>
      filterEntries(expenses, filter).map(({ id }) => id);

    expect(ids(NO_ENTRY_FILTER)).toEqual(['a', 'b', 'c', 'd', 'e']);
    expect(ids({ ...NO_ENTRY_FILTER, name: 'acai' })).toEqual(['d']);
    expect(ids({ ...NO_ENTRY_FILTER, name: 'ADA' })).toEqual(['e']);
    expect(ids({ ...NO_ENTRY_FILTER, categories: ['Comida', 'Lazer'] })).toEqual(['c', 'd', 'e']);
    expect(isFiltering(NO_ENTRY_FILTER)).toBe(false);
    expect(isFiltering({ ...NO_ENTRY_FILTER, name: ' ' })).toBe(false);
    expect(isFiltering({ ...NO_ENTRY_FILTER, categories: ['Casa'] })).toBe(true);
  });

  it('should total the realized and the realized plus planned amounts', () => {
    expect(
      entryTotals([
        buildExpense({ amount: 10 }),
        buildExpense({ amount: 5.5, realized: false }),
        buildExpense({ amount: -2 }),
      ]),
    ).toEqual({ count: 3, realized: 8, planned: 13.5 });
  });

  it('should list the categories in alphabetical order without repeating', () => {
    expect(categoriesOf(expenses)).toEqual(['Casa', 'Comida', 'Lazer']);
  });
});
