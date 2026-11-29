import { Institution } from './institution';
import { PaymentType } from './payment-type';

export interface PaymentMethod {
  id: string;
  name: string;
  paymentType: PaymentType;
  institution: Institution;
  closingDay: number | null;
  dueDay: number | null;
  usageCount: number;
}

export function isCreditCard({ paymentType }: PaymentMethod): boolean {
  return paymentType === 'CREDITO';
}

export function mostUsedFirst(methods: readonly PaymentMethod[]): PaymentMethod[] {
  return [...methods].sort((a, b) => b.usageCount - a.usageCount);
}

export interface NewPaymentMethod {
  paymentType: PaymentType;
  institutionId: string;
  name: string;
  closingDay: number | null;
  dueDay: number | null;
}
