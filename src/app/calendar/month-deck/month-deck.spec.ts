import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideAppLocale } from '../../core/locale';
import { addMonths, todayIsoDate } from '../../shared/iso-date';
import { CalendarEntry } from '../calendar';
import { MonthDeck } from './month-deck';

@Component({
  imports: [MonthDeck],
  template: `
    <app-month-deck
      [entries]="entries()"
      [lastMonth]="lastMonth"
      [dayTemplate]="day"
      [(month)]="month"
      [undated]="undated()"
      (undatedOpened)="opened.set($event)"
      [plansUndated]="plans()"
      (undatedPlanned)="planned.set($event)"
    />
    <ng-template #day let-day let-column="column"
      ><span class="day" [attr.data-column]="column">{{ day.date }}</span></ng-template
    >
  `,
})
class Host {
  readonly entries = signal<CalendarEntry[]>([]);
  readonly undated = signal<ReadonlyMap<string, CalendarEntry[]>>(new Map());
  readonly opened = signal('');
  readonly plans = signal(true);
  readonly planned = signal('');
  readonly month = signal(todayIsoDate().slice(0, 7));
  readonly lastMonth = addMonths(todayIsoDate().slice(0, 7), 3);
}

describe('MonthDeck', () => {
  const thisMonth = todayIsoDate().slice(0, 7);

  async function render() {
    TestBed.configureTestingModule({
      providers: [provideAppLocale(), provideHttpClient(), provideHttpClientTesting()],
    });
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const element: HTMLElement = fixture.nativeElement;
    const { month } = fixture.componentInstance;
    const spin = async (timeStamp: number) => {
      const event = new WheelEvent('wheel', { deltaY: 100, bubbles: true, cancelable: true });
      Object.defineProperty(event, 'timeStamp', { value: timeStamp });
      element.querySelector('.deck')!.dispatchEvent(event);
      await fixture.whenStable();
    };
    return { fixture, element, month, spin };
  }

  it('should lay the days of the month from its first weekday', async () => {
    const { fixture, element, month } = await render();
    month.set('2026-12');
    await fixture.whenStable();

    const days = [...element.querySelectorAll<HTMLElement>('.card.current .day')];
    expect(days).toHaveLength(31);
    expect(days[0].dataset['column']).toBe('3');
    expect(days[1].dataset['column']).toBeUndefined();
    expect(element.querySelector('.card.current .title')?.textContent).toContain(
      'Dezembro de 2026',
    );
    expect(element.querySelector<HTMLElement>('.card.current .days')?.dataset['weeks']).toBe('5');
  });

  it('should name each month, with its distance from the current one', async () => {
    const { fixture, element, month } = await render();
    const tabs = () =>
      [...element.querySelectorAll('.tab')].map(({ textContent }) => textContent.trim());
    expect(tabs()).toEqual(['Há 2 meses', 'Mês passado', 'Este mês', 'Próximo mês', 'Em 2 meses']);

    element.querySelector<HTMLElement>(`.card[data-month="${addMonths(thisMonth, 1)}"]`)!.click();
    await fixture.whenStable();
    expect(month()).toBe(addMonths(thisMonth, 1));
  });

  it('should turn a whole month per wheel notch, up to the last one', async () => {
    const { month, spin } = await render();

    await spin(1000);
    expect(month()).toBe(addMonths(thisMonth, 1));

    for (const time of [2000, 3000, 4000]) {
      await spin(time);
    }
    expect(month()).toBe(addMonths(thisMonth, 3));
  });

  it('should offer the way back on the side of today, only away from its month', async () => {
    const { fixture, element, month } = await render();
    const way = () => element.querySelector<HTMLElement>('.today-return');
    expect(way()).toBeNull();

    month.set(addMonths(thisMonth, -14));
    await fixture.whenStable();
    expect(way()?.classList).toContain('after');

    way()!.click();
    await fixture.whenStable();
    expect(month()).toBe(thisMonth);
  });

  it('should gather the undated expenses of the month behind a chip, counted in the total', async () => {
    HTMLElement.prototype.hidePopover ??= vi.fn();
    const { fixture, element } = await render();
    const entry: CalendarEntry = {
      key: 'sem-data',
      date: '',
      name: 'Presente',
      amount: 80,
      estimated: false,
      state: 'planned',
      category: 'Outros',
      institutionName: 'Banco',
      paymentLabel: 'Crédito',
      institutionColor: null,
      paymentColor: '#000',
    };
    fixture.componentInstance.undated.set(new Map([[thisMonth, [entry]]]));
    await fixture.whenStable();

    const chip = element.querySelector('.card.current .undated');
    expect(chip?.textContent).toMatch(/1 sem data · R\$\s80,00/);
    expect(element.querySelector('.card.current .total')?.textContent).toMatch(
      /R\$\s0,00\s+de R\$\s80,00/,
    );

    element.querySelector<HTMLElement>('.card.current .undated-entry')!.click();
    expect(fixture.componentInstance.opened()).toBe('sem-data');
  });

  it('should plan an undated expense for the month, except for past months', async () => {
    const { fixture, element, month } = await render();

    element.querySelector<HTMLButtonElement>('.card.current .plan-undated')!.click();
    expect(fixture.componentInstance.planned()).toBe(thisMonth);

    month.set(addMonths(thisMonth, -1));
    await fixture.whenStable();
    expect(element.querySelector('.card.current .plan-undated')).toBeNull();

    month.set(thisMonth);
    fixture.componentInstance.plans.set(false);
    await fixture.whenStable();
    expect(element.querySelector('.card.current .plan-undated')).toBeNull();
  });
});
