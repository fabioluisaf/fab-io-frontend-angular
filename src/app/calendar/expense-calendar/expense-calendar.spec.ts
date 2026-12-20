import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideAppLocale } from '../../core/locale';
import { ExpenseListSelection } from '../../expenses/expense-list-selection';
import { addDays, todayIsoDate } from '../../shared/iso-date';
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
    const title = () => element.querySelector('.title')?.textContent?.replace(/\s+/g, ' ').trim();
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
    expect(title()).toBe('13 a 19 de dezembro de 2026');

    await choose('day');
    expect(title()).toBe('Terça-feira, 15 de dezembro de 2026 · R$ 0,00');

    await choose('year');
    expect(title()).toBe('2026');
  });

  it('should open the day view from a day', async () => {
    const { fixture, element, title } = await render();

    element.querySelector<HTMLElement>('[data-date="2026-12-20"]')!.click();
    await fixture.whenStable();

    expect(title()).toBe('Domingo, 20 de dezembro de 2026 · R$ 0,00');
    expect(element.querySelectorAll('app-day-expenses')).toHaveLength(5);
    expect(element.querySelectorAll('.day-block:not(.aside)')).toHaveLength(1);
  });

  it('should show the total of the day in the title, with what is planned', async () => {
    const { fixture, title, choose } = await render();
    const entry = { date: todayIsoDate(), estimated: false };
    fixture.componentRef.setInput('entries', [
      { ...entry, key: 'a', name: 'Mercado', amount: 10, state: 'realized' },
      { ...entry, key: 'b', name: 'Luz', amount: 1200.5, state: 'planned', estimated: true },
      { ...entry, key: 'c', name: 'Cinema', amount: 7, state: 'realized', date: '2026-01-01' },
    ]);
    fixture.componentRef.setInput('period', todayIsoDate().slice(0, 7));
    await choose('day');

    expect(title()).toMatch(/ · ~R\$ 1\.210,50$/);

    await choose('month');
    expect(title()).not.toContain('R$');
  });

  it('should offer the way back on the side of today, only away from it', async () => {
    const { fixture, element, choose } = await render();
    const way = () => element.querySelector('.today-return');
    const open = async (date: string) => {
      fixture.componentRef.setInput('period', date);
      await fixture.whenStable();
    };
    fixture.componentRef.setInput('period', todayIsoDate().slice(0, 7));
    expect(way()).toBeNull();

    await choose('day');
    expect(way()).toBeNull();
    expect(element.querySelector('.controls .chip')).toBeNull();

    await open(addDays(todayIsoDate(), 1));
    expect(way()?.classList).toContain('before');

    await open(addDays(todayIsoDate(), -1));
    expect(way()?.classList).toContain('after');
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

  it('should change days only with a new wheel spin after the end of a long list', async () => {
    const { element, choose } = await render();
    await choose('day');
    const scroller = element.querySelector<HTMLElement>('.scroller')!;
    const day = element.querySelector<HTMLElement>('.day-block:not(.aside)')!;
    const scrollTo = vi.fn();
    scroller.scrollTo = scrollTo;
    Object.defineProperty(day, 'scrollHeight', { value: 1000 });
    Object.defineProperty(day, 'clientHeight', { value: 400 });
    vi.spyOn(day, 'matches').mockReturnValue(true);
    const spin = (timeStamp: number) => {
      const event = new WheelEvent('wheel', { deltaY: 100, bubbles: true, cancelable: true });
      Object.defineProperty(event, 'timeStamp', { value: timeStamp });
      day.dispatchEvent(event);
    };

    spin(1000);
    day.scrollTop = 600;
    spin(1200);
    spin(1400);
    expect(scrollTo).not.toHaveBeenCalled();

    spin(1800);
    expect(scrollTo).toHaveBeenCalledTimes(1);
  });
});
