import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { BarChart } from '../../shared/bar-chart/bar-chart';
import { LineChart } from '../../shared/line-chart/line-chart';
import { buildFill } from '../testing/fueling-builder';
import { FuelingCharts } from './fueling-charts';

describe('FuelingCharts', () => {
  const fills = [
    buildFill(),
    buildFill({ id: 'a2', date: '2026-11-25', ethanolLiters: 0, kmPerLiter: 10.542 }),
    buildFill({ id: 'a1', date: '2026-11-12', kmPerLiter: null, distance: null }),
  ];

  const older = buildFill({ id: 'a0', date: '2026-10-20', kmPerLiter: 12, totalPaid: 100 });

  async function render() {
    const fixture = TestBed.createComponent(FuelingCharts);
    fixture.componentRef.setInput('fills', fills);
    fixture.componentRef.setInput('history', [...fills, older]);
    await fixture.whenStable();
    const charts = fixture.debugElement.queryAll(By.directive(LineChart));
    const lines = charts.map((chart) => chart.componentInstance as LineChart);
    const bars = fixture.debugElement.query(By.directive(BarChart)).componentInstance as BarChart;
    const titles = [...(fixture.nativeElement as HTMLElement).querySelectorAll('.chart-title')].map(
      ({ textContent }) => textContent,
    );

    return { lines, bars, titles };
  }

  it('should draw the four charts', async () => {
    const { titles } = await render();

    expect(titles).toEqual(['Consumo', 'Gasto por mês', 'Preço do litro', 'Álcool no tanque']);
  });

  it('should plot the consumption from the oldest fill, with the average as reference', async () => {
    const { lines } = await render();
    const [consumption] = lines;

    expect(consumption.series()[0].points.map(({ value }) => value)).toEqual([10.542, 9.625]);
    expect(consumption.reference()).toBeCloseTo(662 / 68.782, 6);
    expect(lines.map((line) => line.marks())).toEqual(['points', 'points', 'points']);
  });

  it('should plot the moving average of the consumption, warmed up by the older fills', async () => {
    const { lines } = await render();
    const [, trend] = lines[0].series();

    expect([trend.name, trend.trend]).toEqual(['Média móvel', true]);
    expect(trend.points.map(({ value }) => Math.round(value * 10000) / 10000)).toEqual([
      11.5626, 10.9813,
    ]);
    expect(trend.points.map(({ time }) => time)).toEqual(
      lines[0].series()[0].points.map(({ time }) => time),
    );
  });

  it('should plot the price of each fuel only when it was bought', async () => {
    const { lines } = await render();
    const [gasoline, ethanol] = lines[1].series();

    expect([gasoline.name, ethanol.name]).toEqual(['Gasolina', 'Álcool']);
    expect(gasoline.points).toHaveLength(3);
    expect(ethanol.points).toHaveLength(2);
    expect(gasoline.color).not.toBe(ethanol.color);
  });

  it('should plot the ethanol in the tank as a percentage from zero', async () => {
    const { lines } = await render();

    expect(lines[2].fromZero()).toBe(true);
    expect(lines[2].series()[0].points[0].value).toBeCloseTo(52.11, 2);
  });

  it('should total the spending by month', async () => {
    const { bars } = await render();

    expect(
      bars.bars().map(({ id, value, detail }) => [id, Math.round(value * 100) / 100, detail]),
    ).toEqual([
      ['2026-11', 387.68, 'em 2 abastecimentos'],
      ['2026-12', 193.84, 'em 1 abastecimento'],
    ]);
  });

  it('should put the moving average of the spending on each month', async () => {
    const { bars } = await render();

    expect(bars.trendName()).toBe('Média móvel');
    expect(bars.bars().map(({ trend }) => Math.round((trend ?? 0) * 100) / 100)).toEqual([
      186.3, 188.56,
    ]);
    expect(bars.bars()[1].trendLabel).toMatch(/188[.,]56/);
  });
});
