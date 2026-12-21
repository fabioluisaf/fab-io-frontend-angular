import { Component, input } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { provideAppLocale } from '../../core/locale';
import { Expense, ExpenseFilter } from '../expense';
import { ExpenseCard } from '../expense-card/expense-card';
import { ExpenseListSelection } from '../expense-list-selection';
import { ExpensesApi } from '../expenses-api';
import { buildExpense } from '../testing/expense-builder';
import { TotalsExpenses } from './totals-expenses';

@Component({ selector: 'app-expense-card', template: '{{ expense().name }}' })
class ExpenseCardStub {
  readonly expense = input.required<Expense>();
  readonly selectable = input(false);
  readonly selected = input(false);
}

const CASA: ExpenseFilter = { kind: 'category', id: 'Casa', label: 'Casa' };

describe('TotalsExpenses', () => {
  async function render(
    listRange: ExpensesApi['listRange'],
    filters: readonly ExpenseFilter[] = [],
  ) {
    TestBed.configureTestingModule({
      providers: [
        provideAppLocale(),
        ExpenseListSelection,
        { provide: ExpensesApi, useValue: { listRange } },
      ],
    });
    TestBed.overrideComponent(TotalsExpenses, {
      remove: { imports: [ExpenseCard] },
      add: { imports: [ExpenseCardStub] },
    });
    const fixture = TestBed.createComponent(TotalsExpenses);
    fixture.componentRef.setInput('month', '2026-12');
    fixture.componentRef.setInput('filters', filters);
    await fixture.whenStable();
    return { fixture, element: fixture.nativeElement as HTMLElement };
  }

  it('should list the month expenses by day, with the planned ones last', async () => {
    const listRange = vi.fn(() =>
      of({
        realized: [
          buildExpense({ id: 'a', name: 'Aluguel', date: '2026-12-05' }),
          buildExpense({ id: 'b', name: 'Luz', date: '2026-12-05' }),
          buildExpense({ id: 'c', name: 'Geladeira', date: '2026-06-15' }),
        ],
        planned: [buildExpense({ id: 'd', name: 'Presentes', realized: false })],
      }),
    );
    const { element } = await render(listRange, [CASA]);

    expect(listRange).toHaveBeenCalledWith({ start: '2026-12-01', end: '2026-12-31' }, [CASA]);
    expect(element.querySelector('h2')?.textContent).toBe('Gastos filtrados');
    expect(element.querySelector('.count')?.textContent).toBe('4 gastos');
    const days = [...element.querySelectorAll('.day')].map((day) => ({
      label: day.querySelector('.day-label')?.textContent?.trim(),
      names: [...day.querySelectorAll('app-expense-card')].map((card) => card.textContent),
    }));
    expect(days).toHaveLength(3);
    expect(days[0].names).toEqual(['Aluguel', 'Luz']);
    expect(days[1].names).toEqual(['Geladeira']);
    expect(days[2]).toEqual({ label: 'Planejados', names: ['Presentes'] });
  });

  it('should say when the month has no expenses', async () => {
    const { element } = await render(() => of({ realized: [], planned: [] }));

    expect(element.querySelector('h2')?.textContent).toBe('Gastos do mês');
    expect(element.querySelector('.feedback')?.textContent).toContain('Nenhum gasto neste mês.');
  });

  it('should list a custom range instead of the month', async () => {
    const listRange = vi.fn(() => of({ realized: [], planned: [] }));
    const { fixture, element } = await render(listRange);

    fixture.componentRef.setInput('customRange', { start: '2026-11-20', end: '2027-01-10' });
    await fixture.whenStable();

    expect(listRange).toHaveBeenLastCalledWith({ start: '2026-11-20', end: '2027-01-10' }, []);
    expect(element.querySelector('h2')?.textContent).toBe('Gastos filtrados');
    expect(element.querySelector('.feedback')?.textContent).toContain('Nenhum gasto encontrado.');
  });

  it('should offer a retry when the expenses fail to load', async () => {
    const { element } = await render(() => throwError(() => new Error('falhou')));

    expect(element.querySelector('[role="alert"]')?.textContent).toContain(
      'Não foi possível carregar os gastos.',
    );
  });
});
