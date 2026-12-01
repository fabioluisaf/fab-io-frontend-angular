import { lateLabel } from './late-label';

describe('lateLabel', () => {
  it('should tell how late a date is only after it has passed', () => {
    expect(lateLabel('2026-12-02', '2026-12-01')).toBeNull();
    expect(lateLabel('2026-12-01', '2026-12-01')).toBeNull();
    expect(lateLabel('2026-11-30', '2026-12-01')).toBe('Atrasado 1 dia');
    expect(lateLabel('2026-11-27', '2026-12-01')).toBe('Atrasado 4 dias');
  });
});
