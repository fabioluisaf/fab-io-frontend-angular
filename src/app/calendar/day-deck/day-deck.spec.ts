import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideAppLocale } from '../../core/locale';
import { ExpenseListSelection } from '../../expenses/expense-list-selection';
import { addDays, todayIsoDate } from '../../shared/iso-date';
import { DayDeck } from './day-deck';

describe('DayDeck', () => {
  const today = todayIsoDate();

  async function render(date = today, lastDate = addDays(today, 30)) {
    TestBed.configureTestingModule({
      providers: [
        provideAppLocale(),
        provideHttpClient(),
        provideHttpClientTesting(),
        ExpenseListSelection,
      ],
    });
    const fixture = TestBed.createComponent(DayDeck);
    const inputs = { entries: [], realized: [], planned: [], date, lastDate };
    for (const [name, value] of Object.entries(inputs)) {
      fixture.componentRef.setInput(name, value);
    }
    await fixture.whenStable();
    const element: HTMLElement = fixture.nativeElement;
    const current = () => element.querySelector<HTMLElement>('.card.current')!;
    const spin = async (timeStamp: number, deltaY = 100) => {
      const event = new WheelEvent('wheel', { deltaY, bubbles: true, cancelable: true });
      Object.defineProperty(event, 'timeStamp', { value: timeStamp });
      current().querySelector('.sheet')!.dispatchEvent(event);
      await fixture.whenStable();
    };
    return { fixture, element, current, spin, shown: () => fixture.componentInstance.date() };
  }

  it('should keep only the current day reachable, with its neighbors behind', async () => {
    const { element, current } = await render();

    expect(current().dataset['date']).toBe(today);
    const days = [...element.querySelectorAll<HTMLElement>('app-day-expenses')];
    expect(days.map(({ inert }) => inert)).toEqual([true, true, true, false, true, true, true]);
  });

  it('should bring the clicked neighbor to the front', async () => {
    const { fixture, element, shown } = await render();

    element.querySelector<HTMLElement>(`[data-date="${addDays(today, 1)}"]`)!.click();
    await fixture.whenStable();

    expect(shown()).toBe(addDays(today, 1));
  });

  it('should not select text on repeated clicks outside the current day', async () => {
    const { element, current } = await render();
    const press = (card: Element, detail = 2) =>
      card.dispatchEvent(new MouseEvent('mousedown', { detail, bubbles: true, cancelable: true }));

    expect(press(element.querySelector('.card:not(.current)')!)).toBe(false);
    expect(press(element.querySelector('.deck')!)).toBe(false);
    expect(press(current())).toBe(false);

    press(current(), 1);
    expect(press(current())).toBe(true);
  });

  it('should turn one day per wheel notch and add up small movements', async () => {
    const { shown, spin } = await render();

    await spin(1000);
    expect(shown()).toBe(addDays(today, 1));

    await spin(2000, -20);
    await spin(2020, -20);
    expect(shown()).toBe(addDays(today, 1));

    await spin(2040, -20);
    expect(shown()).toBe(today);
  });

  it('should change days only with a new wheel spin after the end of a long list', async () => {
    const { current, shown, spin } = await render();
    const list = current().querySelector('.sheet')!;
    Object.defineProperty(list, 'scrollHeight', { value: 1000 });
    Object.defineProperty(list, 'clientHeight', { value: 400 });

    await spin(1000);
    list.scrollTop = 600;
    await spin(1200);
    await spin(1400);
    expect(shown()).toBe(today);

    await spin(1800);
    expect(shown()).toBe(addDays(today, 1));
  });

  it('should outline today and show the total of the day beside its date', async () => {
    const { fixture, element, current } = await render(addDays(today, 1));
    const entry = { key: 'a', name: 'Luz', date: today, amount: 1200.5, estimated: true };
    fixture.componentRef.setInput('entries', [
      { ...entry, state: 'planned' },
      { ...entry, key: 'b', amount: 10, estimated: false, state: 'realized' },
    ]);
    await fixture.whenStable();

    const outlined = [...element.querySelectorAll<HTMLElement>('.card.today')];
    expect(outlined.map(({ dataset }) => dataset['date'])).toEqual([today]);
    expect(outlined[0].querySelector('.day-total')?.textContent).toMatch(
      /R\$\s10,00\s+de ~R\$\s1\.210,50/,
    );
    expect(current().querySelector('.day-total')?.textContent).toMatch(/R\$\s0,00\s+de R\$\s0,00/);
  });

  it('should tell past, today and future apart, with the distance from today', async () => {
    const { element } = await render();

    const cards = [...element.querySelectorAll<HTMLElement>('.card')];
    expect(cards.map((card) => card.querySelector('.tab')?.textContent.trim())).toEqual([
      'Há 3 dias',
      'Há 2 dias',
      'Ontem',
      'Hoje',
      'Amanhã',
      'Em 2 dias',
      'Em 3 dias',
    ]);
    expect(cards.filter((card) => card.classList.contains('past'))).toHaveLength(3);
    expect(cards.filter((card) => card.classList.contains('future'))).toHaveLength(3);
  });

  it('should stop at the last day', async () => {
    const { element, shown, spin } = await render(today, today);

    await spin(1000);

    expect(shown()).toBe(today);
    expect(element.querySelectorAll('.card')).toHaveLength(4);
  });

  it('should move with the arrow keys', async () => {
    const { fixture, element, shown } = await render();

    element
      .querySelector('.deck')!
      .dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft' }));
    await fixture.whenStable();

    expect(shown()).toBe(addDays(today, -1));
  });

  it('should offer the way back on the side of today, only away from it', async () => {
    const { fixture, element, shown } = await render();
    const way = () => element.querySelector<HTMLElement>('.today-return');
    expect(way()).toBeNull();

    fixture.componentRef.setInput('date', addDays(today, 1));
    await fixture.whenStable();
    expect(way()?.classList).toContain('before');

    fixture.componentRef.setInput('date', addDays(today, -40));
    await fixture.whenStable();
    expect(way()?.classList).toContain('after');

    way()!.click();
    await fixture.whenStable();
    expect(shown()).toBe(today);
    expect(way()).toBeNull();
  });
});
