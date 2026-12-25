import { TestBed } from '@angular/core/testing';
import { FuelingSummary as Summary } from '../fueling-insights';
import { buildFill } from '../testing/fueling-builder';
import { FuelingSummary } from './fueling-summary';

describe('FuelingSummary', () => {
  const summary: Summary = {
    latest: buildFill(),
    recentKmPerLiter: 9.9,
    periodKmPerLiter: 10.5,
    recentCostPerKm: 0.55,
    recentDistance: 1692,
    month: '2026-12',
    monthSpent: 193.84,
    monthFills: 1,
    previousMonthSpent: 560.98,
  };

  async function render(changes: Partial<Summary> = {}) {
    const fixture = TestBed.createComponent(FuelingSummary);
    fixture.componentRef.setInput('summary', { ...summary, ...changes });
    fixture.componentRef.setInput('tankLiters', 54);
    await fixture.whenStable();
    const element: HTMLElement = fixture.nativeElement;
    const info = element.querySelector('.tile:last-child .name app-ethanol-info .panel');
    const explanation = info?.textContent?.replace(/\s+/g, ' ').trim();

    element.querySelector('app-ethanol-info')?.remove();

    const tiles = [...element.querySelectorAll('.tile')].map((tile) =>
      tile.textContent?.replace(/\s+/g, ' ').trim(),
    );

    return Object.assign(tiles, { explanation });
  }

  it('should show the four numbers with what they are compared to', async () => {
    const [consumption, cost, month, ethanol] = await render();

    expect(consumption).toMatch(
      /Consumo recente 9[.,]9 km\/L 0[.,]6 abaixo da média do período \(10[.,]5\)/,
    );
    expect(cost).toMatch(/Custo por km R\$\s?0[.,]55 Últimos 5 abastecimentos, 1[.,]692 km/);
    expect(month).toMatch(
      /Gasto em \w+ ?R\$\s?193[.,]84 1 abastecimento; mês anterior R\$\s?560[.,]98/,
    );
    expect(ethanol).toMatch(/Álcool no tanque ?52[.,]1% 28[.,]1 L de 54 L, em /);
  });

  it('should explain the ethanol share of the latest fill', async () => {
    expect((await render()).explanation).toMatch(/Do tanque cheio 28[.,]138 L ÷ 54 L 52[.,]11%/);
  });

  it('should tell when the recent consumption is above or equal to the average', async () => {
    expect((await render({ recentKmPerLiter: 11 }))[0]).toMatch(/0[.,]5 acima da média/);
    expect((await render({ recentKmPerLiter: 10.5 }))[0]).toContain('Igual à média do período');
  });

  it('should explain the missing numbers of the first fill', async () => {
    const [consumption, cost] = await render({
      recentKmPerLiter: null,
      periodKmPerLiter: null,
      recentCostPerKm: null,
      recentDistance: 0,
    });

    expect(consumption).toBe('Consumo recente — Aparece a partir do segundo abastecimento');
    expect(cost).toContain('Custo por km —');
  });
});
