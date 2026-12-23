import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideAppLocale } from '../../core/locale';
import { EditRequests } from '../../core/edit-requests';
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
    const openDay = async (date: string) => {
      fixture.componentRef.setInput('entries', [
        { key: date, date, name: 'Gasto', amount: 10, estimated: false, state: 'realized' },
      ]);
      await fixture.whenStable();
      element.querySelector<HTMLElement>(`[data-date="${date}"] .entry`)!.click();
      await fixture.whenStable();
    };
    return { fixture, element, title, views, choose, openDay };
  }

  it('should follow the chosen view in the title, around the last shown day', async () => {
    const { title, choose, openDay } = await render();
    expect(title()).toBe('Dezembro de 2026');

    await openDay('2026-12-15');
    await choose('month');

    await choose('week');
    expect(title()).toBe('3ª semana de dezembro de 2026');

    await choose('day');
    expect(title()).toBe('Terça-feira, 15 de dezembro de 2026');

    await choose('year');
    expect(title()).toBe('2026');
  });

  it('should open the day view from a day', async () => {
    const { element, title, openDay } = await render();

    await openDay('2026-12-20');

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
        [...list.querySelectorAll('.entry:not(.entry-ghost) .entry-name')].map(
          ({ textContent }) => textContent,
        ),
      );
    expect(lists()).toEqual([['Mercado', 'Cinema']]);

    await choose('week');

    expect(lists()).toEqual([['Mercado'], ['Cinema']]);
    expect(element.querySelectorAll('.group-title')).toHaveLength(1);
  });

  it('should shape the recurring expenses as an arrow and say so to screen readers', async () => {
    const { fixture, element } = await render();
    const entry = { date: '2026-12-15', amount: 10, estimated: false };
    fixture.componentRef.setInput('entries', [
      { ...entry, key: 'a', name: 'Aluguel', state: 'realized', recurring: true },
      { ...entry, key: 'b', name: 'Internet', state: 'planned', recurring: true },
      { ...entry, key: 'c', name: 'Cinema', state: 'planned', recurring: false },
    ]);
    await fixture.whenStable();

    const shown = [
      ...element.querySelectorAll('[data-date="2026-12-15"] .entry:not(.entry-ghost)'),
    ].map((item) => [
      item.querySelector('app-arrow-shape')?.classList.contains('dashed') ?? null,
      item.querySelector('.visually-hidden')?.textContent,
    ]);
    expect(shown).toEqual([
      [false, 'recorrente'],
      [true, 'planejado, recorrente'],
      [null, 'planejado'],
    ]);
  });

  it('should load older months when the day view gets close to the first one', async () => {
    const { fixture, element, openDay } = await render();
    element.querySelector<HTMLElement>('.card[data-month="2026-11"]')!.click();
    await fixture.whenStable();
    fixture.componentInstance.firstMonth.set('2026-11');

    await openDay('2026-11-05');

    expect(fixture.componentInstance.firstMonth()).toBe('2026-08');
  });

  it('should load older months when the month view gets close to the first one', async () => {
    const { fixture, element } = await render();

    element.querySelector<HTMLElement>('.card[data-month="2026-11"]')!.click();
    await fixture.whenStable();

    expect(fixture.componentInstance.firstMonth()).toBe('2026-05');
  });

  it('should show up to three expenses a day in the month, telling how many are left', async () => {
    const { fixture, element } = await render();
    fixture.componentRef.setInput(
      'entries',
      [50, 40, 30, 20, 10].map((amount, index) => ({
        key: String(index),
        date: '2026-12-15',
        name: `Gasto ${amount}`,
        amount,
        estimated: false,
        state: 'realized',
      })),
    );
    await fixture.whenStable();

    const day = element.querySelector('.card.current [data-date="2026-12-15"]')!;
    expect(day.querySelectorAll('.entry:not(.entry-ghost)')).toHaveLength(3);
    expect(day.querySelector('.more')?.textContent.trim()).toBe('+ 2 gastos');
  });

  it('should add an expense only from the button of the day, in the month and in the week', async () => {
    const { fixture, element, choose } = await render();
    const requests = TestBed.inject(EditRequests);

    element
      .querySelector<HTMLButtonElement>('.card.current [data-date="2026-12-15"] .entry-ghost')!
      .click();
    await fixture.whenStable();

    expect(requests.request()).toEqual({ kind: 'new-expense', date: '2026-12-15' });
    expect(fixture.componentInstance.view()).toBe('month');
    requests.consume();

    element.querySelector<HTMLElement>('.card.current [data-date="2026-12-14"]')!.click();
    await fixture.whenStable();
    expect(requests.request()).toBeNull();
    expect(fixture.componentInstance.view()).toBe('day');

    await choose('week');
    element.querySelector<HTMLButtonElement>('[data-date="2026-12-14"] .entry-ghost')!.click();
    await fixture.whenStable();
    expect(requests.request()).toEqual({ kind: 'new-expense', date: '2026-12-14' });
  });
});
