export const CAR_NAME_MAX = 100;

export interface CarChanges {
  name: string;
  tankLiters: number;
  initialEthanolShare: number;
}

export interface Car extends CarChanges {
  id: string;
}

export interface FillChanges {
  date: string;
  odometer: number;
  gasolinePrice: number;
  gasolineLiters: number;
  ethanolPrice: number;
  ethanolLiters: number;
}

export interface EthanolBreakdown {
  tankLiters: number;
  previousShare: number;
  leftoverLiters: number;
  leftoverEthanol: number;
  addedEthanol: number;
  gasolineBlend: number;
  gasolineEthanol: number;
}

export interface Fill extends FillChanges {
  id: string;
  liters: number;
  totalPaid: number;
  costPerLiter: number;
  distance: number | null;
  days: number | null;
  kmPerLiter: number | null;
  litersPerKm: number | null;
  costPerKm: number | null;
  tankEthanolLiters: number;
  tankEthanolShare: number;
  ethanolBreakdown: EthanolBreakdown;
}

export interface FillDraft {
  date: string;
  odometer: number | null;
  gasolinePrice: number | null;
  gasolineLiters: number | null;
  ethanolPrice: number | null;
  ethanolLiters: number | null;
}

export type FillField = 'date' | 'odometer' | 'gasoline' | 'ethanol';

export type FillPosition = Pick<Fill, 'date' | 'odometer'>;

export function parseDecimal(text: string): number | null {
  const normalized = text.trim().replace(',', '.');
  return /^\d+(\.\d+)?$/.test(normalized) ? Number(normalized) : null;
}

export function decimalText(value: number | null | undefined): string {
  return value === null || value === undefined ? '' : String(value).replace('.', ',');
}

export function draftLiters(draft: FillDraft): number {
  return (draft.gasolineLiters ?? 0) + (draft.ethanolLiters ?? 0);
}

export function draftTotal(draft: FillDraft): number {
  return (
    (draft.gasolinePrice ?? 0) * (draft.gasolineLiters ?? 0) +
    (draft.ethanolPrice ?? 0) * (draft.ethanolLiters ?? 0)
  );
}

export function outOfOrder(fill: FillPosition, other: FillPosition): boolean {
  const dateOrder = Math.sign(fill.date.localeCompare(other.date));
  const odometerOrder = Math.sign(fill.odometer - other.odometer);
  return odometerOrder === 0 || (dateOrder !== 0 && dateOrder !== odometerOrder);
}

export function fillErrors(
  draft: FillDraft,
  car: Car,
  others: readonly FillPosition[],
): Record<FillField, string | null> {
  const noFuel = draftLiters(draft) <= 0;
  const overTank = draftLiters(draft) > car.tankLiters;
  return {
    date: draft.date ? null : 'Informe a data',
    odometer: odometerError(draft, others),
    gasoline:
      fuelError(draft.gasolinePrice, draft.gasolineLiters) ??
      (noFuel ? 'Informe os litros' : overTank ? 'Passa do tanque' : null),
    ethanol:
      fuelError(draft.ethanolPrice, draft.ethanolLiters) ?? (overTank ? 'Passa do tanque' : null),
  };
}

export function toFillChanges(draft: FillDraft): FillChanges {
  return {
    date: draft.date,
    odometer: draft.odometer ?? 0,
    gasolinePrice: draft.gasolinePrice ?? 0,
    gasolineLiters: draft.gasolineLiters ?? 0,
    ethanolPrice: draft.ethanolPrice ?? 0,
    ethanolLiters: draft.ethanolLiters ?? 0,
  };
}

function odometerError(draft: FillDraft, others: readonly FillPosition[]): string | null {
  const { date, odometer } = draft;
  if (odometer === null || odometer <= 0 || !Number.isInteger(odometer)) {
    return 'Informe o km';
  }
  return date && others.some((other) => outOfOrder({ date, odometer }, other))
    ? 'Fora de ordem com outro abastecimento'
    : null;
}

function fuelError(price: number | null, liters: number | null): string | null {
  if (liters === null) {
    return 'Litros inválidos';
  }
  if (liters > 0 && !price) {
    return 'Informe o preço';
  }
  return null;
}
