import {
  formatCompactMoney,
  formatDate,
  formatLocalDate,
  formatMinutes,
  formatMoney,
  formatNumber,
  formatPercent,
  formatPhone,
  formatRelative,
  percentChange,
} from './format';

describe('format', () => {
  it('"no data" is a dash, never zero', () => {
    expect(formatNumber(null)).toBe('—');
    expect(formatPercent(null)).toBe('—');
    expect(formatMinutes(undefined)).toBe('—');
    expect(formatMoney(null)).toBe('—');
    expect(formatPercent(0)).toBe('0%');
  });

  it('groups thousands with a plain space', () => {
    expect(formatNumber(1234567)).toBe('1 234 567');
    expect(formatMoney(150000)).toBe('150 000 so‘m');
    expect(formatPercent(66.66)).toBe('66,7%');
  });

  it('shortens large sums', () => {
    expect(formatCompactMoney(450_000)).toBe('450 ming');
    expect(formatCompactMoney(1_250_000)).toBe('1,3 mln');
    expect(formatCompactMoney(2_000_000_000)).toBe('2 mlrd');
  });

  it('turns minutes into a readable duration', () => {
    expect(formatMinutes(12.4)).toBe('12 daq');
    expect(formatMinutes(125)).toBe('2 soat 5 daq');
    expect(formatMinutes(120)).toBe('2 soat');
    expect(formatMinutes(60 * 27)).toBe('1 kun 3 soat');
  });

  it('formats Uzbek phone numbers', () => {
    expect(formatPhone('+998901234567')).toBe('+998 90 123 45 67');
    expect(formatPhone('12345')).toBe('12345');
  });

  it('shows UTC instants in the city zone', () => {
    // 19:00 UTC = 00:00 Toshkent (ertasi kun)
    expect(formatDate('2026-11-30T19:00:00.000Z', 'Asia/Tashkent', 'datetime')).toBe(
      '01.12.2026, 00:00',
    );
    expect(formatDate('2026-11-30T19:00:00.000Z', 'Asia/Tashkent', 'date')).toBe('01.12.2026');
    expect(formatLocalDate('2026-12-07', false)).toBe('07.12');
  });

  it('relative time in both directions', () => {
    const now = Date.parse('2026-12-07T12:00:00Z');
    expect(formatRelative('2026-12-07T11:55:00Z', now)).toBe('5 daq oldin');
    expect(formatRelative('2026-12-07T15:00:00Z', now)).toBe('3 soatdan keyin');
    expect(formatRelative('2026-12-05T12:00:00Z', now)).toBe('2 kun oldin');
  });

  it('percent change is null when the previous value is zero', () => {
    expect(percentChange(15, 10)).toBe(50);
    expect(percentChange(5, 0)).toBeNull();
    expect(percentChange(null, 3)).toBeNull();
  });
});
