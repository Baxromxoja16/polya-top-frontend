import { addDays, daysBetween, isLocalDate, startOfMonth, todayIn } from './dates';
import { cleanParams } from './url-state';

describe('dates', () => {
  it('does local-date arithmetic without zone drift', () => {
    expect(addDays('2026-12-01', -1)).toBe('2026-11-30');
    expect(addDays('2026-02-28', 1)).toBe('2026-03-01');
    expect(startOfMonth('2026-12-17')).toBe('2026-12-01');
    expect(daysBetween('2026-12-01', '2026-12-07')).toBe(7);
  });

  it('today is taken in the city zone', () => {
    // 20:30 UTC = ertasi kun 01:30 Toshkent
    expect(todayIn('Asia/Tashkent', new Date('2026-12-06T20:30:00Z'))).toBe('2026-12-07');
  });

  it('validates the format', () => {
    expect(isLocalDate('2026-12-07')).toBe(true);
    expect(isLocalDate('07.12.2026')).toBe(false);
    expect(isLocalDate(null)).toBe(false);
  });
});

describe('cleanParams', () => {
  it('drops empty values and joins lists', () => {
    expect(
      cleanParams({ a: 'x', b: null, c: undefined, d: '', e: 0, f: ['PENDING', 'EXPIRED'], g: [] }),
    ).toEqual({ a: 'x', e: '0', f: 'PENDING,EXPIRED' });
  });
});
