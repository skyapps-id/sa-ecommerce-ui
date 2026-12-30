import { describe, expect, it } from 'vitest';
import type { OrderAddress, TripStop } from '@sa-ecommerce/api';
import { canFinish, changeFor, directionsLink, move, whatsappLink } from './delivery';

it('moves one place, never out of the list', () => {
	expect(move(['a', 'b', 'c'], 1, -1)).toEqual(['b', 'a', 'c']);
	expect(move(['a', 'b'], 0, -1)).toEqual(['a', 'b']);
	expect(move(['a', 'b'], 1, 1)).toEqual(['a', 'b']);
});

it('counts the change', () => {
	expect(changeFor('168000', '200000')).toBe(32000);
	expect(changeFor('168000', '')).toBe(-168000);
});

it.each([
	['081234', 'https://wa.me/6281234?text=a%20b'],
	['+62 812-34', 'https://wa.me/6281234?text=a%20b']
])('whatsapp %s', (phone, want) => {
	expect(whatsappLink(phone, 'a b')).toBe(want);
});

it('navigates to the pin, or to the address without one', () => {
	const a = { address_line: 'Jl. A 1', city: 'Bandung', latitude: -6.9, longitude: 107.6 };
	expect(directionsLink(a as OrderAddress)).toContain('destination=-6.9%2C107.6');
	expect(directionsLink({ ...a, latitude: null } as OrderAddress)).toContain('Jl.%20A%201');
});

describe('canFinish', () => {
	const stops = (...s: TripStop['status'][]) => s.map((status) => ({ status }) as TripStop);
	it.each([
		['all tried', 'on_road', stops('delivered', 'failed'), true],
		['one left', 'on_road', stops('delivered', 'heading'), false],
		['ended', 'done', stops('failed'), false]
	] as const)('%s', (_, status, list, want) => {
		expect(canFinish({ status, stops: [...list] })).toBe(want);
	});
});
