import {
  decimalText,
  draftLiters,
  draftTotal,
  FillDraft,
  fillErrors,
  outOfOrder,
  parseDecimal,
  toFillChanges,
} from './fueling';
import { buildCar } from './testing/fueling-builder';

describe('fueling', () => {
  const draft: FillDraft = {
    date: '2026-12-07',
    odometer: 222186,
    gasolinePrice: 6.25,
    gasolineLiters: 24.391,
    ethanolPrice: 4.14,
    ethanolLiters: 10,
  };
  const previous = { date: '2026-11-25', odometer: 221855 };
  const noErrors = { date: null, odometer: null, gasoline: null, ethanol: null };

  it('should read numbers typed with comma or dot', () => {
    expect(parseDecimal(' 6,25 ')).toBe(6.25);
    expect(parseDecimal('24.391')).toBe(24.391);
    expect(parseDecimal('222186')).toBe(222186);
    expect(parseDecimal('')).toBeNull();
    expect(parseDecimal('-1')).toBeNull();
    expect(parseDecimal('1,2,3')).toBeNull();
    expect(parseDecimal('abc')).toBeNull();
  });

  it('should write numbers with comma', () => {
    expect(decimalText(6.25)).toBe('6,25');
    expect(decimalText(54)).toBe('54');
    expect(decimalText(null)).toBe('');
    expect(decimalText(undefined)).toBe('');
  });

  it('should add up the liters and the amount paid', () => {
    expect(draftLiters(draft)).toBeCloseTo(34.391, 3);
    expect(draftTotal(draft)).toBeCloseTo(193.84, 2);
    expect(draftTotal({ ...draft, ethanolPrice: null, ethanolLiters: null })).toBeCloseTo(
      152.44,
      2,
    );
  });

  it('should tell when date and odometer disagree with another fill', () => {
    expect(outOfOrder({ date: '2026-12-07', odometer: 222186 }, previous)).toBe(false);
    expect(outOfOrder({ date: '2026-11-25', odometer: 221900 }, previous)).toBe(false);
    expect(outOfOrder({ date: '2026-12-07', odometer: 221000 }, previous)).toBe(true);
    expect(outOfOrder({ date: '2026-11-01', odometer: 222000 }, previous)).toBe(true);
    expect(outOfOrder({ date: '2026-12-07', odometer: 221855 }, previous)).toBe(true);
  });

  it('should accept a complete fill', () => {
    expect(fillErrors(draft, buildCar(), [previous])).toEqual(noErrors);
    expect(
      fillErrors({ ...draft, ethanolPrice: 0, ethanolLiters: 0 }, buildCar(), [previous]),
    ).toEqual(noErrors);
  });

  it('should ask for the date and the odometer', () => {
    expect(fillErrors({ ...draft, date: '', odometer: null }, buildCar(), [])).toEqual({
      ...noErrors,
      date: 'Informe a data',
      odometer: 'Informe o km',
    });
    expect(fillErrors({ ...draft, odometer: 10.5 }, buildCar(), []).odometer).toBe('Informe o km');
    expect(fillErrors({ ...draft, odometer: 221000 }, buildCar(), [previous]).odometer).toBe(
      'Fora de ordem com outro abastecimento',
    );
  });

  it('should ask for some fuel, with its price, that fits the tank', () => {
    const car = buildCar();

    expect(fillErrors({ ...draft, gasolineLiters: 0, ethanolLiters: 0 }, car, [])).toEqual({
      ...noErrors,
      gasoline: 'Informe os litros',
    });
    expect(fillErrors({ ...draft, gasolineLiters: null }, car, []).gasoline).toBe(
      'Litros inválidos',
    );
    expect(fillErrors({ ...draft, ethanolPrice: 0 }, car, []).ethanol).toBe('Informe o preço');
    expect(fillErrors({ ...draft, gasolineLiters: 50 }, car, [])).toEqual({
      ...noErrors,
      gasoline: 'Passa do tanque',
      ethanol: 'Passa do tanque',
    });
  });

  it('should fill the blanks with zero when sending', () => {
    expect(toFillChanges({ ...draft, ethanolPrice: null, ethanolLiters: null })).toEqual({
      date: '2026-12-07',
      odometer: 222186,
      gasolinePrice: 6.25,
      gasolineLiters: 24.391,
      ethanolPrice: 0,
      ethanolLiters: 0,
    });
  });
});
