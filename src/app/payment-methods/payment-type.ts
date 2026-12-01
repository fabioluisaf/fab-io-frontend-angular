export type PaymentType = 'CREDITO' | 'DEBITO' | 'PIX' | 'BOLETO' | 'DOC' | 'TED';

export const PAYMENT_TYPE_LABELS: Readonly<Record<PaymentType, string>> = {
  CREDITO: 'Crédito',
  DEBITO: 'Débito',
  PIX: 'Pix',
  BOLETO: 'Boleto',
  DOC: 'DOC',
  TED: 'TED',
};

export const PAYMENT_TYPE_ORDER: readonly PaymentType[] = [
  'CREDITO',
  'PIX',
  'DEBITO',
  'BOLETO',
  'DOC',
  'TED',
];

interface RankedPayment {
  id: string;
  paymentType: PaymentType;
  institution: { name: string };
}

export function byPaymentTypeThenUsage(
  usage: ReadonlyMap<string, number>,
): (a: RankedPayment, b: RankedPayment) => number {
  return (a, b) =>
    PAYMENT_TYPE_ORDER.indexOf(a.paymentType) - PAYMENT_TYPE_ORDER.indexOf(b.paymentType) ||
    (usage.get(b.id) ?? 0) - (usage.get(a.id) ?? 0) ||
    a.institution.name.localeCompare(b.institution.name, 'pt-BR');
}

export function paymentColorOf(paymentType: PaymentType): string {
  return `var(--payment-${paymentType.toLowerCase()}-border)`;
}
