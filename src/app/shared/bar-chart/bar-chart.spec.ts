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
    return { fixture, element, texts, dispatch };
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

  it('should draw the trend over the bars and tell its value under the pointer', async () => {
    const { fixture, element, texts, dispatch } = await render(
      bars.map((bar, index) => ({ ...bar, trend: 300 + index * 100, trendLabel: `R$ ${index}` })),
    );
    fixture.componentRef.setInput('trendName', 'Média móvel');

    expect(element.querySelector('.trend')?.getAttribute('d')).toMatch(
      /^M[\d.]+ 103L[\d.]+ 71\.3L/,
    );
    expect(element.querySelector('.trend-dot')).toBeNull();

    await dispatch(element.querySelectorAll('.hit')[1], 'pointerenter');

    expect(texts('.tooltip-row')[1]).toMatch(/Média móvel\s+R\$ 1/);
    expect(element.querySelector('.trend-dot')?.getAttribute('cy')).toBeCloseTo(71.33, 1);
  });

  it('should leave the trend out when the bars have none', async () => {
    const { element, texts, dispatch } = await render();

    await dispatch(element.querySelectorAll('.hit')[1], 'pointerenter');

    expect(element.querySelector('.trend, .trend-halo, .trend-dot')).toBeNull();
    expect(texts('.tooltip-row')).toHaveLength(1);
  });

  it('should tell when there is nothing to draw', async () => {
    const { element } = await render([]);

    expect(element.querySelector('.empty')?.textContent).toBe('Sem dados no período');
  });
});
