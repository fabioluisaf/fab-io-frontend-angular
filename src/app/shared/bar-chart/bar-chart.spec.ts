import { TestBed } from '@angular/core/testing';
import { BarChart, ChartBar } from './bar-chart';

describe('BarChart', () => {
  const bars: ChartBar[] = [
    { id: '2026-10', label: 'outubro 2026', tick: 'out', value: 351.13, valueLabel: 'R$ 351,13' },
    {
      id: '2026-11',
      label: 'novembro 2026',
      tick: 'nov',
      value: 560.98,
      valueLabel: 'R$ 560,98',
      detail: 'em 3 abastecimentos',
    },
    { id: '2026-12', label: 'dezembro 2026', tick: 'dez', value: 0, valueLabel: 'R$ 0,00' },
  ];

  async function render(shown = bars) {
    const fixture = TestBed.createComponent(BarChart);
    fixture.componentRef.setInput('label', 'Gasto por mês');
    fixture.componentRef.setInput('bars', shown);
    await fixture.whenStable();
    const element: HTMLElement = fixture.nativeElement;
    const texts = (selector: string) =>
      [...element.querySelectorAll(selector)].map(({ textContent }) => textContent?.trim());
    const dispatch = async (target: Element, type: string) => {
      target.dispatchEvent(new Event(type));
      await fixture.whenStable();
    };
    return { element, texts, dispatch };
  }

  it('should draw one bar for each item from a zero baseline', async () => {
    const { element, texts } = await render();

    expect(element.querySelector('.plot')?.getAttribute('aria-label')).toBe('Gasto por mês');
    expect(element.querySelectorAll('.bar')).toHaveLength(3);
    expect(texts('.tick')).toEqual(['0', '200', '400', '600', 'out', 'nov', 'dez']);
    expect(element.querySelectorAll('.bar')[2].getAttribute('d')).toContain('V198');
  });

  it('should show the bar under the pointer and dim the others', async () => {
    const { element, texts, dispatch } = await render();
    const hits = element.querySelectorAll('.hit');

    await dispatch(hits[1], 'pointerenter');

    expect(texts('.tooltip-title')).toEqual(['novembro 2026']);
    expect(texts('.tooltip-row')[0]).toMatch(/R\$ 560,98\s+em 3 abastecimentos/);
    expect(
      [...element.querySelectorAll('.bar')].map((bar) => bar.classList.contains('dimmed')),
    ).toEqual([true, false, true]);

    await dispatch(element.querySelector('.plot')!, 'pointerleave');

    expect(element.querySelector('.tooltip, .dimmed')).toBeNull();
  });

  it('should tell when there is nothing to draw', async () => {
    const { element } = await render([]);

    expect(element.querySelector('.empty')?.textContent).toBe('Sem dados no período');
  });
});
