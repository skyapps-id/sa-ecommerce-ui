import { describe, expect, it } from 'vitest';
import { clockOffset, formatHourMinute, msLeft, pad, parts } from './countdown';

describe('countdown', () => {
	it('uses the server clock, not the device clock', () => {
		const device = Date.parse('2026-12-29T05:00:00Z');
		// The device runs 10 minutes fast.
		const offset = clockOffset('2026-12-29T04:50:00Z', device);
		expect(offset).toBe(-10 * 60_000);
		expect(msLeft('2026-12-29T05:00:00Z', offset, device)).toBe(10 * 60_000);
		expect(msLeft('2026-12-29T04:00:00Z', offset, device)).toBe(0);
		expect(clockOffset(undefined, device)).toBe(0);
		expect(msLeft('not a date', 0, device)).toBe(0);
	});

	it('splits into hours, minutes and seconds', () => {
		expect(parts(((25 * 60 + 3) * 60 + 9) * 1000 + 999)).toEqual({
			hours: 25,
			minutes: 3,
			seconds: 9
		});
		expect(parts(-5)).toEqual({ hours: 0, minutes: 0, seconds: 0 });
		expect(pad(7)).toBe('07');
	});

	it('shows store time', () => {
		expect(formatHourMinute('2026-12-29T05:00:00Z', 'id')).toBe('12.00');
		expect(formatHourMinute('2026-12-29T05:00:00Z', 'en')).toBe('12:00');
	});
});
