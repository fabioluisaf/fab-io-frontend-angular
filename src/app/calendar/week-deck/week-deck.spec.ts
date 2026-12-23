import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideAppLocale } from '../../core/locale';
import { addDays, todayIsoDate } from '../../shared/iso-date';
import { CalendarEntry, weekStart } from '../calendar';
import { WeekDeck } from './week-deck';

@Component({
  imports: [WeekDeck],
  template: `
    <app-week-deck
      [entries]="entries()"
      [lastDate]="lastDate"
      [dayTemplate]="day"
      [(start)]="start"
    />
    <ng-template #day let-day
      ><span class="day">{{ day.date }}</span></ng-template
    >
  `,
})
class Host {
  readonly entries = signal<CalendarEntry[]>([]);
  readonly start = signal(weekStart(todayIsoDate()));
  readonly lastDate = addDays(weekStart(todayIsoDate()), 20);
}

describe('WeekDeck', () => {
  const thisWeek = weekStart(todayIsoDate());

  async function render() {
    TestBed.configureTestingModule({
      providers: [provideAppLocale(), provideHttpClient(), provideHttpClientTesting()],
    });
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const element: HTMLElement = fixture.nativeElement;
    const { start } = fixture.componentInstance;
    const current = () => element.querySelector<HTMLElement>('.card.current .days');
    const spin = async (timeStamp: number, deltaY = 100) => {
      const event = new WheelEvent('wheel', { deltaY, bubbles: true, cancelable: true });
      Object.defineProperty(event, 'timeStamp', { value: timeStamp });
      (current() ?? element.querySelector('.deck')!).dispatchEvent(event);
      await fixture.whenStable();
    };
    return { fixture, element, start, current, spin };
  }

  it('should show the seven days of the week, with only it reachable', async () => {
    const { element, current } = await render();

    const days = [...current()!.querySelectorAll('.day')].map(({ textContent }) => textContent);
    expect(days).toEqual(Array.from({ length: 7 }, (_, index) => addDays(thisWeek, index)));
    const weeks = [...element.querySelectorAll<HTMLElement>('.content')];
    expect(weeks.map(({ inert }) => inert)).toEqual([true, true, false, true, true]);
  });

  it('should name each week, with its distance from the current one', async () => {
    const { fixture, element, start } = await render();
    const tabs = () =>
      [...element.querySelectorAll('.tab')].map(({ textContent }) => textContent.trim());
    expect(tabs()).toEqual([
      'Há 2 semanas',
      'Semana passada',
      'Esta semana',
      'Próxima semana',
      'Em 2 semanas',
    ]);

    element.querySelector<HTMLElement>(`.card[data-start="${addDays(thisWeek, -7)}"]`)!.click();
    await fixture.whenStable();
    expect(start()).toBe(addDays(thisWeek, -7));
  });

  it('should show what was spent in the week out of all that is expected', async () => {
    const { fixture, element } = await render();
    const entry: Omit<CalendarEntry, 'key' | 'date' | 'amount'> = {
      name: 'Luz',
      estimated: false,
      state: 'realized',
      recurring: false,
      category: 'Casa',
      institutionName: 'Banco',
      paymentLabel: 'Pix',
      institutionColor: null,
      paymentColor: '#000',
    };
    fixture.componentInstance.entries.set([
      { ...entry, key: 'a', date: thisWeek, amount: 10 },
      {
        ...entry,
        key: 'b',
        date: addDays(thisWeek, 2),
        amount: 30,
        estimated: true,
        state: 'planned',
      },
    ]);
    await fixture.whenStable();

    const total = element.querySelector('.card.current .total')?.textContent;
    expect(total).toMatch(/R\$\s10,00\s+de ~R\$\s40,00/);
  });

  it('should turn a whole week per wheel notch, up to the last one', async () => {
    const { start, spin } = await render();

    await spin(1000);
    expect(start()).toBe(addDays(thisWeek, 7));

    await spin(2000);
    await spin(3000);
    expect(start()).toBe(addDays(thisWeek, 14));
  });

  it('should scroll a long week before turning it', async () => {
    const { start, current, spin } = await render();
    const list = current()!;
    Object.defineProperty(list, 'scrollHeight', { value: 1000 });
    Object.defineProperty(list, 'clientHeight', { value: 400 });

    await spin(1000);
    expect(start()).toBe(thisWeek);

    list.scrollTop = 600;
    await spin(2000);
    expect(start()).toBe(addDays(thisWeek, 7));
  });

  it('should offer the way back on the side of today, only away from its week', async () => {
    const { fixture, element, start } = await render();
    const way = () => element.querySelector<HTMLElement>('.today-return');
    expect(way()).toBeNull();

    start.set(addDays(thisWeek, 7));
    await fixture.whenStable();
    expect(way()?.classList).toContain('before');

    start.set(addDays(thisWeek, -70));
    await fixture.whenStable();
    expect(way()?.classList).toContain('after');

    way()!.click();
    await fixture.whenStable();
    expect(start()).toBe(thisWeek);
    expect(way()).toBeNull();
  });
});
