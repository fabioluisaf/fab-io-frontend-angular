import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideAppLocale } from '../../core/locale';
import { todayIsoDate } from '../../shared/iso-date';
import { CalendarEntry } from '../calendar';
import { YearDeck } from './year-deck';

@Component({
  imports: [YearDeck],
  template: `
    <app-year-deck
      [entries]="entries()"
      [lastYear]="lastYear"
      [(year)]="year"
      (monthOpened)="opened.set($event)"
    />
  `,
})
class Host {
  readonly entries = signal<CalendarEntry[]>([]);
  readonly year = signal(todayIsoDate().slice(0, 4));
  readonly lastYear = String(Number(todayIsoDate().slice(0, 4)) + 1);
  readonly opened = signal('');
}

describe('YearDeck', () => {
  const thisYear = todayIsoDate().slice(0, 4);
  const yearAfter = (years: number) => String(Number(thisYear) + years);

  async function render() {
    TestBed.configureTestingModule({
      providers: [provideAppLocale(), provideHttpClient(), provideHttpClientTesting()],
    });
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const element: HTMLElement = fixture.nativeElement;
    return { fixture, element, host: fixture.componentInstance };
  }

  it('should name each year, up to the last one, with its distance from the current one', async () => {
    const { element } = await render();

    const tabs = [...element.querySelectorAll('.tab')].map(({ textContent }) => textContent.trim());
    expect(tabs).toEqual(['Há 2 anos', 'Ano passado', 'Este ano', 'Próximo ano']);
    expect(element.querySelectorAll('.card.current app-year-month')).toHaveLength(12);
  });

  it('should open a month of the year and turn to another year', async () => {
    const { fixture, element, host } = await render();

    element.querySelector<HTMLElement>('.card.current app-year-month button')!.click();
    expect(host.opened()).toBe(`${thisYear}-01`);

    element.querySelector<HTMLElement>(`.card[data-year="${yearAfter(-1)}"]`)!.click();
    await fixture.whenStable();
    expect(host.year()).toBe(yearAfter(-1));
  });

  it('should offer the way back on the side of today, only away from its year', async () => {
    const { fixture, element, host } = await render();
    const way = () => element.querySelector<HTMLElement>('.today-return');
    expect(way()).toBeNull();

    host.year.set(yearAfter(-3));
    await fixture.whenStable();
    expect(way()?.classList).toContain('after');

    way()!.click();
    await fixture.whenStable();
    expect(host.year()).toBe(thisYear);
  });
});
