import { describe, expect, it } from 'vitest';
import { headingOf, startOf } from './map-glide.js';

const at: [number, number] = [107.6, -6.9];

describe('the way a vehicle points', () => {
	it('is counted clockwise from north', () => {
		expect(headingOf(at, [107.6, -6.89])).toBeCloseTo(0);
		expect(headingOf(at, [107.61, -6.9])).toBeCloseTo(90);
		expect(headingOf(at, [107.6, -6.91])).toBeCloseTo(180);
		expect(headingOf(at, [107.59, -6.9])).toBeCloseTo(270);
	});
	it('ignores a trembling GPS', () => {
		expect(headingOf(at, [107.60002, -6.9])).toBeNull();
	});
	it('starts down the road, unless that begins elsewhere', () => {
		const line: [number, number][] = [at, [107.60001, -6.9], [107.6, -6.905], [107.7, -6.905]];
		expect(startOf(line, at)).toBeCloseTo(180);
		expect(startOf(line, [107.7, -6.9])).toBeNull();
		expect(startOf([], at)).toBeNull();
	});
});
