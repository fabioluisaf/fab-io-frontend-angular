import { TestBed } from '@angular/core/testing';
import { ChartSeries, LineChart } from './line-chart';

describe('LineChart', () => {
  const time = (month: number, day: number) => new Date(2026, month - 1, day).getTime();
  const gasoline: ChartSeries = {
    name: 'Gasolina',
    color: 'blue',
    points: [
      { time: time(10, 6), value: 6.05 },
      { time: time(11, 12), value: 6.05 },
      { time: time(12, 7), value: 6.25 },
    ],
  };
  const ethanol: ChartSeries = {
    name: 'Álcool',
    color: 'orange',
    points: [
      { time: time(10, 6), value: 3.59 },
      { time: time(12, 7), value: 4.14 },
    ],
  };

  async function render(inputs: Record<string, unknown>) {
    const fixture = TestBed.createComponent(LineChart);
    fixture.componentRef.setInput('label', 'Preço do litro');
    Object.entries(inputs).forEach(([name, value]) => fixture.componentRef.setInput(name, value));
    await fixture.whenStable();
    const element: HTMLElement = fixture.nativeElement;
    const texts = (selector: string) =>
      [...element.querySelectorAll(selector)].map(({ textContent }) => textContent?.trim());
    const point = async (clientX: number) => {
      const plot = element.querySelector('.plot')!;
      plot.getBoundingClientRect = () => ({ left: 0 }) as DOMRect;
      plot.dispatchEvent(Object.assign(new Event('pointermove'), { clientX }));
      await fixture.whenStable();
    };
    return { fixture, element, texts, point };
  }

  it('should draw a line for each series over round ticks', async () => {
    const { element, texts } = await render({
      series: [gasoline, ethanol],
      tickFormat: (value: number) => value.toFixed(2),
    });

    expect(element.querySelector('.plot')?.getAttribute('aria-label')).toBe('Preço do litro');
    expect(element.querySelectorAll('.line')).toHaveLength(2);
    expect(element.querySelector('.line')?.getAttribute('d')).toMatch(
      /^M44 [\d.]+L[\d.]+ [\d.]+L584 /,
    );
    expect(texts('.tick').slice(0, 5)).toEqual(['3.00', '4.00', '5.00', '6.00', '7.00']);
    expect(element.querySelectorAll('.end-label, .reference, .tooltip')).toHaveLength(0);
  });

  it('should draw separate points joined by a thin link when asked', async () => {
    const { element } = await render({ series: [gasoline, ethanol], marks: 'points' });

    expect(element.querySelectorAll('.line')).toHaveLength(0);
    expect(element.querySelectorAll('.dot')).toHaveLength(5);
    expect(
      [...element.querySelectorAll('.link')].map((link) => link.getAttribute('stroke-width')),
    ).toEqual(['1', '1']);
  });

  it('should draw a trend as a plain line and tell its value under the pointer', async () => {
    const trend: ChartSeries = { ...ethanol, name: 'Média móvel', color: 'white', trend: true };
    const { element, texts, point } = await render({
      series: [gasoline, trend],
      marks: 'points',
      valueFormat: (value: number) => value.toFixed(2),
    });

    expect(element.querySelectorAll('.trend')).toHaveLength(1);
    expect(element.querySelectorAll('.dot')).toHaveLength(3);
    expect(element.querySelectorAll('.link')).toHaveLength(1);

    await point(580);

    expect(texts('.tooltip-row')[1]).toMatch(/Média móvel\s+4\.14/);
  });

  it('should name the lines at their ends when asked', async () => {
    const { texts } = await render({ series: [gasoline, ethanol], endLabels: true });

    expect(texts('.end-label')).toEqual(['Gasolina', 'Álcool']);
  });

  it('should draw the reference and start from zero when asked', async () => {
    const { element, texts } = await render({ series: [ethanol], reference: 4, fromZero: true });

    expect(element.querySelector('.reference')).not.toBeNull();
    expect(texts('.tick')[0]).toBe('0');
  });

  it('should show the values of the closest date under the pointer', async () => {
    const { texts, point } = await render({
      series: [gasoline, ethanol],
      valueFormat: (value: number) => `R$ ${value.toFixed(2)}`,
    });

    await point(580);
    expect(texts('.tooltip-title')[0]).toContain('2026');
    expect(texts('.tooltip-value')).toEqual(['R$ 6.25', 'R$ 4.14']);
    expect(texts('.tooltip-row')[0]).toContain('Gasolina');

    await point(360);
    expect(texts('.tooltip-value')).toEqual(['R$ 6.05']);
  });

  it('should hide the tooltip when the pointer leaves', async () => {
    const { fixture, element, point } = await render({ series: [gasoline] });
    await point(50);
    expect(element.querySelector('.tooltip')).not.toBeNull();

    element.querySelector('.plot')!.dispatchEvent(new Event('pointerleave'));
    await fixture.whenStable();

    expect(element.querySelector('.tooltip')).toBeNull();
  });

  it('should tell when there is nothing to draw', async () => {
    const { element } = await render({ series: [{ ...gasoline, points: [] }] });

    expect(element.querySelector('.plot')).toBeNull();
    expect(element.querySelector('.empty')?.textContent).toBe('Sem dados no período');
  });
});
