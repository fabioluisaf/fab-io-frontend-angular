import { Component, input } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { EditRequests } from '../../core/edit-requests';
import { provideAppLocale } from '../../core/locale';
import { Expense } from '../../expenses/expense';
import { ExpenseCard } from '../../expenses/expense-card/expense-card';
import { buildExpense } from '../../expenses/testing/expense-builder';
import { InViewport } from '../../shared/in-viewport';
import { planEntries } from '../plan';
import { PlannedList } from './planned-list';

@Component({ selector: 'app-expense-card', template: '' })
class ExpenseCardStub {
  readonly expense = input.required<Expense>();
}

describe('PlannedList', () => {
  const scrollIntoView = vi.fn();
  const expenses = Array.from({ length: 120 }, (_, index) =>
    buildExpense({
      id: `gasto-${index}`,
      name: `Gasto ${index}`,
      amount: 10,
      date: `2027-${index < 60 ? '01' : '02'}-10`,
      realized: false,
    }),
  );

  beforeEach(() => {
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        observe = vi.fn();
        disconnect = vi.fn();
      },
    );
    scrollIntoView.mockClear();
    Element.prototype.scrollIntoView = scrollIntoView;
    TestBed.configureTestingModule({
      providers: [provideAppLocale()],
    });
    TestBed.overrideComponent(PlannedList, {
      remove: { imports: [ExpenseCard] },
      add: { imports: [ExpenseCardStub] },
    });
  });

  afterEach(() => vi.unstubAllGlobals());

  async function render() {
    const fixture = TestBed.createComponent(PlannedList);
    fixture.componentRef.setInput('entries', planEntries(expenses, []));
    await fixture.whenStable();
    const element: HTMLElement = fixture.nativeElement;
    return { fixture, element, cards: () => element.querySelectorAll('app-expense-card').length };
  }

  it('should ask to plan something on the day of its heading, but not without a date', async () => {
    const fixture = TestBed.createComponent(PlannedList);
    fixture.componentRef.setInput(
      'entries',
      planEntries(
        [
          buildExpense({ date: '2027-01-10', realized: false }),
          buildExpense({
            id: 'sem',
            date: null,
            invoiceDueDate: '2027-02-20',
            realized: false,
          }),
        ],
        [],
      ),
    );
    await fixture.whenStable();
    const element: HTMLElement = fixture.nativeElement;

    expect(element.querySelectorAll('.add')).toHaveLength(1);
    element.querySelector<HTMLButtonElement>('.add')!.click();

    expect(TestBed.inject(EditRequests).request()).toEqual({
      kind: 'new-recurring',
      suggestion: null,
      date: '2027-01-10',
    });
  });

  it('should load more at the end and always show the total of the whole month', async () => {
    const { fixture, element, cards } = await render();
    const sentinel = () => fixture.debugElement.query(By.directive(InViewport));
    expect(cards()).toBe(50);
    expect(element.querySelector('.month-total')?.textContent).toMatch(/R\$\s600,00/);

    sentinel().injector.get(InViewport).inViewportChange.emit(true);
    await fixture.whenStable();
    expect(cards()).toBe(100);

    sentinel().injector.get(InViewport).inViewportChange.emit(true);
    await fixture.whenStable();
    expect(cards()).toBe(120);
    expect(sentinel()).toBeNull();
  });

  it('should jump to a month that is not on the page yet', async () => {
    const { fixture, cards } = await render();

    fixture.componentInstance['jumpTo']('2027-02');
    await fixture.whenStable();

    expect(cards()).toBe(110);
    expect(scrollIntoView).toHaveBeenCalledWith({ block: 'start' });
  });
});
