import { Fill } from './fueling';

const HEADER = [
  'Data',
  'Km Total',
  'Valor G (R$)',
  'G (L)',
  'Valor A (R$)',
  'A (L)',
  'Consumo (km/L)',
  'Consumo (L/km)',
  'Custo (R$/L)',
  'Custo (R$/Km)',
  'Km desde ultimo abastecimento',
  'Intervalo (Dias)',
  'Qtd Álcool (L)',
  '% Álcool',
];

const BYTE_ORDER_MARK = '\uFEFF';

export function fillsCsv(fills: readonly Fill[]): string {
  const rows = [...fills]
    .sort((a, b) => a.date.localeCompare(b.date) || a.odometer - b.odometer)
    .map((fill) => [
      fill.date.split('-').reverse().join('/'),
      String(fill.odometer),
      fill.gasolinePrice.toFixed(2),
      fill.gasolineLiters.toFixed(3),
      fill.ethanolPrice.toFixed(2),
      fill.ethanolLiters.toFixed(3),
      fixed(fill.kmPerLiter, 3),
      fixed(fill.litersPerKm, 4),
      fill.costPerLiter.toFixed(2),
      fixed(fill.costPerKm, 2),
      fixed(fill.distance, 0),
      fixed(fill.days, 0),
      fill.tankEthanolLiters.toFixed(3),
      `${(fill.tankEthanolShare * 100).toFixed(2)}%`,
    ]);

  return BYTE_ORDER_MARK + [HEADER, ...rows].map((row) => row.map(quoted).join(',')).join('\r\n');
}

function fixed(value: number | null, digits: number): string {
  return value === null ? '' : value.toFixed(digits);
}

function quoted(value: string): string {
  return /[",\r\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value;
}
