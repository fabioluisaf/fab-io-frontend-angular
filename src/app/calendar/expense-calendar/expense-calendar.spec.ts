import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideAppLocale } from '../../core/locale';
import { ExpenseListSelection } from '../../expenses/expense-list-selection';
import { ExpenseCalendar } from './expense-calendar';

describe('ExpenseCalendar', () => {
  async function render() {
    TestBed.configureTestingModule({
      providers: [
        provideAppLocale(),
        provideHttpClient(),
        provideHttpClientTesting(),
        ExpenseListSelection,
      ],
    });
    const fixture = TestBed.createComponent(ExpenseCalendar);
    const inputs = {
      entries: [],
      realized: [],
      planned: [],
      firstMonth: '2026-11',
      lastMonth: '2026-12',
      view: 'month',
      period: '2026-12',
    };
    for (const [name, value] of Object.entries(inputs)) {
      fixture.componentRef.setInput(name, value);
    }
    await fixture.whenStable();
    const element: HTMLElement = fixture.nativeElement;
    const title = () => element.querySelector('.title')?.textContent;
    const views = () =>
      [...element.querySelectorAll('.option-label')].map(({ textContent }) => textContent);
    const choose = async (view: string) => {
      element.querySelector<HTMLInputElement>(`input[value="${view}"]`)!.click();
      await fixture.whenStable();
    };
    return { fixture, element, title, views, choose };
  }

  it('should follow the chosen view in the title, around the last shown day', async () => {
    const { fixture, element, title, choose } = await render();
    expect(title()).toBe('Dezembro de 2026');

    element.querySelector<HTMLElement>('[data-date="2026-12-15"]')!.click();
    await fixture.whenStable();
    await choose('month');

    await choose('week');
    expect(title()).toBe('3ª semana de dezembro de 2026');

    await choose('day');
    expect(title()).toBe('Terça-feira, 15 de dezembro de 2026');

    await choose('year');
    expect(title()).toBe('2026');
  });

  it('should open the day view from a day', async () => {
    const { fixture, element, title } = await render();

    element.querySelector<HTMLElement>('[data-date="2026-12-20"]')!.click();
    await fixture.whenStable();

    expect(title()).toBe('Domingo, 20 de dezembro de 2026');
    expect(element.querySelectorAll('app-day-expenses')).toHaveLength(7);
    expect(element.querySelectorAll('.card.current')).toHaveLength(1);
  });

  it('should separate the planned expenses in the week but not in the month', async () => {
    const { fixture, element, choose } = await render();
    const entry = { date: '2026-12-15', amount: 10, estimated: false };
    fixture.componentRef.setInput('entries', [
      { ...entry, key: 'a', name: 'Cinema', state: 'planned' },
      { ...entry, key: 'b', name: 'Mercado', state: 'realized' },
    ]);
    await fixture.whenStable();
    const lists = () =>
      [...element.querySelectorAll('[data-date="2026-12-15"] .entries')].map((list) =>
        [...list.querySelectorAll('.entry-name')].map(({ textContent }) => textContent),
      );
    expect(lists()).toEqual([['Cinema', 'Mercado']]);

    await choose('week');

    expect(lists()).toEqual([['Mercado'], ['Cinema']]);
    expect(element.querySelectorAll('.group-title')).toHaveLength(1);
  });

  it('should load older months when the day view gets close to the first one', async () => {
    const { fixture, element } = await render();

    element.querySelector<HTMLElement>('[data-date="2026-11-05"]')!.click();
    await fixture.whenStable();

    expect(fixture.componentInstance.firstMonth()).toBe('2026-08');
  });
});
