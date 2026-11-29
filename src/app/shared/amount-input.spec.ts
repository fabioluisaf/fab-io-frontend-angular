import { TestBed } from '@angular/core/testing';
import { provideAppLocale } from '../core/locale';
import { centsFormatter, centsFromInput, toCents } from './amount-input';

describe('amount input', () => {
  it('should read only the digits, as cents, up to the limit', () => {
    expect(centsFromInput('R$ 1.234,56')).toBe(123456);
    expect(centsFromInput('')).toBe(0);
    expect(centsFromInput('12345678901234567')).toBe(1234567890123);
  });

  it('should convert amounts to cents without floating point leftovers', () => {
    expect(toCents(1.1)).toBe(110);
    expect(toCents(19.99)).toBe(1999);
  });

  it('should format cents in the app currency', () => {
    TestBed.configureTestingModule({ providers: [provideAppLocale()] });
    const format = TestBed.runInInjectionContext(() => centsFormatter());

    expect(format(123456)).toMatch(/^R\$\s1\.234,56$/);
  });
});
