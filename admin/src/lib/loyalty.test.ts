import { describe, expect, it } from 'vitest';
import { loyaltyForm, loyaltyInput, spendFor } from './loyalty';

const settings = {
	enabled: true,
	amount_per_point: '10000',
	tiers: [
		{ id: 'bronze', name: 'Bronze', min_points: 0 },
		{ id: 'gold', name: 'Gold', min_points: 1500 }
	]
};

describe('loyalty form', () => {
	it('saves back what it loaded', () => {
		const form = loyaltyForm(settings);
		expect(form.amount).toBe('10.000');
		expect(form.tiers[1].min).toBe('1.500');
		expect(loyaltyInput(form)).toEqual(settings);
	});

	it('leaves bad numbers for the server to reject on their field', () => {
		const form = loyaltyForm(settings);
		form.amount = '';
		form.tiers[1].min = 'abc';
		const out = loyaltyInput(form);
		expect(out.amount_per_point).toBe('0');
		expect(out.tiers[1].min_points).toBe(-1);
	});

	it('says how much spending reaches a tier', () => {
		const form = loyaltyForm(settings);
		expect(spendFor(form, form.tiers[1])).toBe('15000000');
		form.tiers[1].min = '';
		expect(spendFor(form, form.tiers[1])).toBeNull();
	});
});
