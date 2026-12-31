import { describe, expect, it } from 'vitest';
import { cut, headingOf, startOf } from './map-glide.js';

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

describe('cut', () => {
	const line: [number, number][] = [
		[107.6, -6.9],
		[107.61, -6.9],
		[107.61, -6.91]
	];
	it('splits where the driver is', () => {
		const c = cut(line, [107.605, -6.9001])!;
		expect(c.before).toHaveLength(2);
		expect(c.after).toHaveLength(3);
		expect(c.before[1][0]).toBeCloseTo(107.605, 5);
		expect(c.before[1]).toEqual(c.after[0]);
	});
	it('leaves the line whole when they are elsewhere or it is empty', () => {
		expect(cut(line, [107.65, -6.95])).toBeNull();
		expect(cut([], [107.6, -6.9])).toBeNull();
	});
	it('keeps a loop ahead of a driver who stands still', () => {
		const loop: [number, number][] = [
			[107.6, -6.9],
			[107.601, -6.9],
			[107.601, -6.9002],
			[107.6, -6.9002]
		];
		expect(cut(loop, [107.6, -6.90015])!.before.every((p) => p[0] === 107.6)).toBe(true);
	});
	it('does not skip to a later pass of the same street', () => {
		const back: [number, number][] = [...line, [107.61, -6.9], [107.6, -6.9]];
		expect(cut(back, [107.6001, -6.9], 1000)!.before).toHaveLength(2);
	});
});
