import { fillsCsv } from './fueling-csv';
import { buildFill } from './testing/fueling-builder';

describe('fillsCsv', () => {
  const first = buildFill({
    id: 'a0',
    date: '2023-11-10',
    odometer: 190965,
    gasolinePrice: 5.24,
    gasolineLiters: 28.671,
    ethanolPrice: 0,
    ethanolLiters: 0,
    costPerLiter: 5.24,
    distance: null,
    days: null,
    kmPerLiter: null,
    litersPerKm: null,
    costPerKm: null,
    tankEthanolLiters: 25.79,
    tankEthanolShare: 0.4776,
  });

  it('should write the columns of the spreadsheet, from the oldest fill', () => {
    const lines = fillsCsv([buildFill(), first]).split('\r\n');

    expect(lines).toEqual([
      '\uFEFFData,Km Total,Valor G (R$),G (L),Valor A (R$),A (L),Consumo (km/L),Consumo (L/km),' +
        'Custo (R$/L),Custo (R$/Km),Km desde ultimo abastecimento,Intervalo (Dias),' +
        'Qtd Álcool (L),% Álcool',
      '10/11/2023,190965,5.24,28.671,0.00,0.000,,,5.24,,,,25.790,47.76%',
      '07/12/2026,222186,6.25,24.391,4.14,10.000,9.625,0.1039,5.64,0.59,331,12,28.138,52.11%',
    ]);
  });

  it('should have only the header without fills', () => {
    expect(fillsCsv([]).split('\r\n')).toHaveLength(1);
  });
});
