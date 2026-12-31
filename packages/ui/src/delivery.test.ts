import { describe, expect, it } from 'vitest';
import type { OrderAddress, TripStop } from '@sa-ecommerce/api';
import {
	arrivedRate,
	canFinish,
	changeFor,
	likelyCash,
	directionsLink,
	distanceText,
	minutesOf,
	move,
	stopsLeft,
	whatsappLink
} from './delivery';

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

it('lists the stops left, the one under way first', () => {
	const stop = (seq: number, status: TripStop['status']) => ({ seq, status }) as TripStop;
	const left = stopsLeft([
		stop(1, 'delivered'),
		stop(2, 'pending'),
		stop(3, 'failed'),
		stop(4, 'heading'),
		stop(5, 'pending')
	]);
	expect(left.map((s) => s.seq)).toEqual([4, 2, 5]);
});

it('rates the visits', () => {
	const day = (delivered: number, failed: number) => ({ date: '2026-12-31', delivered, failed });
	expect(arrivedRate([day(0, 0)])).toBeNull();
	expect(arrivedRate([day(5, 0), day(3, 1)])).toBe(89);
});

it('writes distances and minutes', () => {
	expect(distanceText(846, 'id')).toBe('850 m');
	expect(distanceText(2440, 'id')).toBe('2,4 km');
	expect(minutesOf(10)).toBe(1);
	expect(minutesOf(400)).toBe(7);
});

it('offers the round amounts shoppers hand over', () => {
	expect(likelyCash(207_000)).toEqual([210_000, 250_000]);
	expect(likelyCash(200_000)).toEqual([210_000, 250_000]);
	expect(likelyCash(95_000)).toEqual([100_000]);
});
