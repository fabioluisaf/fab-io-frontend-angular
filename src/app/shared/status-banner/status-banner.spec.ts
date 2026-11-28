import { registerLocaleData } from '@angular/common';
import localePt from '@angular/common/locales/pt';
import { describeMoment } from './status-banner';

describe('describeMoment', () => {
  const now = new Date(2026, 10, 27, 18, 0);

  beforeAll(() => registerLocaleData(localePt, 'pt-BR'));

  it('should say today, yesterday or the date of the last sync', () => {
    expect(describeMoment(new Date(2026, 10, 27, 9, 5), now, 'pt-BR')).toBe('hoje às 09:05');
    expect(describeMoment(new Date(2026, 10, 26, 22, 30), now, 'pt-BR')).toBe('ontem às 22:30');
    expect(describeMoment(new Date(2026, 9, 3, 7, 0), now, 'pt-BR')).toBe('03/10 às 07:00');
    expect(describeMoment(new Date(2025, 11, 31, 23, 59), now, 'pt-BR')).toBe(
      '31/12/2025 às 23:59',
    );
  });
});
