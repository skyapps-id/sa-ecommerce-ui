import { describe, expect, it } from 'vitest';
import type { ShippingOption } from '@sa-ecommerce/api';
import {
	branchLabel,
	canCollect,
	chosenOf,
	optionsOf,
	picksOf,
	placesShort,
	pricedBy,
	shipmentsOf
} from './checkout';

const option = (courier_code: string, selected = false): ShippingOption =>
	({
		courier_code,
		service_code: 'REG',
		kind: courier_code === 'pickup' ? 'pickup' : 'provider',
		selected
	}) as ShippingOption;
const branch = { id: 'b1', name: 'Cabang Bandung', place: 'Bandung' };
const codes = (list: ShippingOption[]) => list.map((o) => o.courier_code);

describe('deliveries of one parcel', () => {
	const g = { branch, options: [option('pickup'), option('jne', true), option('sicepat')] };

	it('leaves collecting out unless it was chosen or there are several parcels', () => {
		expect(codes(optionsOf(g, 'deliver', false))).toEqual(['jne', 'sicepat']);
		expect(codes(optionsOf(g, 'deliver', true))).toEqual(['jne', 'sicepat', 'pickup']);
		expect(codes(optionsOf(g, 'pickup', false))).toEqual(['pickup']);
	});

	it('takes the pick, then what the server took, then the first', () => {
		expect(chosenOf(g, g.options, { b1: 'sicepat|REG' })?.courier_code).toBe('sicepat');
		expect(chosenOf(g, g.options, { b1: 'gone|REG' })?.courier_code).toBe('jne');
		expect(chosenOf(g, [option('a'), option('b')], {})?.courier_code).toBe('a');
		expect(chosenOf(g, [], {})).toBeNull();
	});

	it('can only be collected when every branch allows it', () => {
		expect(canCollect([g])).toBe(true);
		expect(canCollect([g, { options: [option('jne')] }])).toBe(false);
		expect(canCollect([])).toBe(false);
	});
});

describe('pricedBy', () => {
	it('is the parcel that differs from what the server priced', () => {
		expect(pricedBy([option('jne', true), option('sicepat')])?.courier_code).toBe('sicepat');
		expect(pricedBy([option('jne', true), option('tiki', true)])?.courier_code).toBe('jne');
	});
	it('waits for every parcel', () => {
		expect(pricedBy([option('jne', true), null])).toBeNull();
		expect(pricedBy([])).toBeNull();
	});
});

describe('shipmentsOf', () => {
	const good = { branch_id: 'b1', courier_code: 'jne', service_code: 'REG' };
	it('reads a form field and a list, and drops the rest', () => {
		expect(shipmentsOf(JSON.stringify([good]))).toEqual([good]);
		expect(shipmentsOf([{ ...good, extra: 1 }, null, { branch_id: 'b1' }, 'x'])).toEqual([good]);
		expect(shipmentsOf('not json')).toEqual([]);
		expect(shipmentsOf(undefined)).toEqual([]);
	});
	it('gives back what was picked', () => {
		expect(picksOf([good])).toEqual({ b1: 'jne|REG' });
	});
});

it('names a branch by its city, or by name when two share it', () => {
	const other = { id: 'b2', name: 'Cabang Dago', place: 'Bandung' };
	expect(branchLabel(branch, [branch])).toBe('Bandung');
	expect(branchLabel(branch, [branch, other])).toBe('Cabang Bandung');
});

it('shortens a list of cities', () => {
	expect(placesShort([])).toBe('');
	expect(placesShort(['Jakarta'])).toBe('Jakarta');
	expect(placesShort(['Jakarta', 'Bandung', 'Solo'])).toBe('Jakarta +2');
});
