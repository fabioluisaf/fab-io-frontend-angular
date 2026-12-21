import { TestBed } from '@angular/core/testing';
import { provideAppLocale } from '../../core/locale';
import { DateRange } from '../date-range';
import { RangeCalendar } from './range-calendar';

describe('RangeCalendar', () => {
  async function render(range: DateRange | null) {
    TestBed.configureTestingModule({ providers: [provideAppLocale()] });
    const fixture = TestBed.createComponent(RangeCalendar);
    fixture.componentRef.setInput('range', range);
    const picked: DateRange[] = [];
    fixture.componentInstance.picked.subscribe((value) => picked.push(value));
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    const day = (label: string) =>
      [...element.querySelectorAll<HTMLButtonElement>('.day')].find((button) =>
        button.getAttribute('aria-label')?.endsWith(label),
      )!;
    return { fixture, element, picked, day };
  }

  it('should show two months with six weeks each, ending in the month of the range', async () => {
    const { element } = await render({ start: '2026-12-05', end: '2026-12-15' });

    const months = [...element.querySelectorAll('.month')];
    expect(months.map((month) => month.querySelector('.month-title')?.textContent)).toEqual([
      'Novembro de 2026',
      'Dezembro de 2026',
    ]);
    expect(months.every((month) => month.querySelectorAll('.days > *').length === 42)).toBe(true);
    expect(element.querySelectorAll('.day.in-range')).toHaveLength(11);
  });

  it('should pick the range with two clicks in any order', async () => {
    const { fixture, element, picked, day } = await render(null);

    day(' 20 de dezembro de 2026').click();
    await fixture.whenStable();
    expect(element.querySelector('.hint')?.textContent).toBe('Agora escolha o último dia');
    expect(picked).toEqual([]);

    day(' 3 de novembro de 2026').click();
    await fixture.whenStable();

    expect(picked).toEqual([{ start: '2026-11-03', end: '2026-12-20' }]);
    expect(element.querySelector('.hint')?.textContent).toBe('Escolha o primeiro dia');
  });

  it('should preview the range while choosing the last day', async () => {
    const { fixture, element, day } = await render(null);

    day(' 10 de dezembro de 2026').click();
    day(' 12 de dezembro de 2026').dispatchEvent(new Event('mouseenter'));
    await fixture.whenStable();

    expect(element.querySelector('.range-start')?.getAttribute('aria-label')).toContain(
      ' 10 de dezembro',
    );
    expect(element.querySelector('.range-end')?.getAttribute('aria-label')).toContain(
      ' 12 de dezembro',
    );
    expect(element.querySelectorAll('.day.in-range')).toHaveLength(3);
  });

  it('should move between months', async () => {
    const { fixture, element } = await render({ start: '2026-12-05', end: '2026-12-15' });

    element.querySelector<HTMLButtonElement>('[aria-label="Próximo mês"]')!.click();
    await fixture.whenStable();

    expect(element.querySelector('.month-title')?.textContent).toBe('Dezembro de 2026');
  });
});
