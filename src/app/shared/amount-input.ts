import { inject, LOCALE_ID } from '@angular/core';

const MAX_AMOUNT_DIGITS = 13;

export function toCents(amount: number): number {
  return Math.round(amount * 100);
}

export function centsFromInput(value: string): number {
  return Number(value.replace(/\D/g, '').slice(0, MAX_AMOUNT_DIGITS) || '0');
}

export function centsFormatter(): (cents: number) => string {
  const currency = new Intl.NumberFormat(inject(LOCALE_ID), { style: 'currency', currency: 'BRL' });
  return (cents) => currency.format(cents / 100);
}

export function placeCaretAtEnd(input: HTMLInputElement): void {
  input.setSelectionRange(input.value.length, input.value.length);
}

export function moveCaretToEnd(event: Event): void {
  const input = event.target as HTMLInputElement;
  requestAnimationFrame(() => placeCaretAtEnd(input));
}
