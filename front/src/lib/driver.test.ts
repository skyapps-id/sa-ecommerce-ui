import { describe, expect, it } from 'vitest';
import type { OrderDriverStatus } from '@sa-ecommerce/api';
import { approachOf, distanceText, metresBetween, minutesOf } from './driver';

const home: [number, number] = [107.6, -6.9];
const now = Date.parse('2026-12-31T10:00:00Z');

function seen(
	metresNorth: number,
	over: Partial<OrderDriverStatus> = {},
	age = 5
): OrderDriverStatus {
	return {
		driver: { name: 'Amrul', phone: '0812', vehicle: 'motorcycle', plate_no: '', heading: true },
		turn: { number: 1, total: 1, before: 0 },
		stops: [],
		passed: [],
		store: null,
		position: {
			latitude: home[1] + metresNorth / 111_195,
			longitude: home[0],
			accuracy: 10,
			updated_at: new Date(now - age * 1000).toISOString()
		},
		way: { line: [], distance: metresNorth * 1.3, duration: 120 },
		...over
	};
}

describe('approachOf', () => {
	it.each([
		['far', seen(2000), 'way'],
		['near', seen(250), 'soon'],
		['at the door', seen(30), 'here'],
		[
			'near, but a long way round',
			seen(250, { way: { line: [], distance: 3000, duration: 500 } }),
			'way'
		],
		['no way known', seen(2000, { way: null }), 'coming'],
		['near without a way', seen(200, { way: null }), 'soon'],
		['an old position', seen(30, {}, 200), 'coming'],
		['no position', seen(30, { position: null }), 'coming'],
		['nothing yet', null, 'coming']
	])('%s', (_, s, want) => expect(approachOf(s, home, now)).toBe(want));

	it('needs the address and a driver who heads there', () => {
		const s = seen(30);
		expect(approachOf(s, null, now)).toBe('coming');
		expect(approachOf({ ...s, driver: { ...s.driver!, heading: false } }, home, now)).toBe(
			'coming'
		);
	});
});

it('reads distances and minutes', () => {
	expect(Math.round(metresBetween(home, [107.6, -6.891]))).toBe(1001);
	expect(distanceText(4, 'id')).toBe('10 m');
	expect(distanceText(704, 'id')).toBe('700 m');
	expect(distanceText(2440, 'id')).toBe('2,4 km');
	expect(minutesOf(10)).toBe(1);
	expect(minutesOf(200)).toBe(3);
});
