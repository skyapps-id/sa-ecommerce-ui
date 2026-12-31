import { describe, expect, it } from 'vitest';
import { DemoDrive, pointAlong, type Leg } from './demo-drive.js';

// 0.001 degree of latitude is 111.32 m.
const line: [number, number][] = [
	[107.6, -6.9],
	[107.6, -6.901],
	[107.6, -6.903]
];
const leg = (stopId: string, distance: number, way = line): Leg => ({
	stopId,
	line: way,
	distance
});

describe('pointAlong', () => {
	it('walks down the line and stops at its end', () => {
		expect(pointAlong(line, 0)).toEqual(line[0]);
		expect(pointAlong(line, 222.64)[1]).toBeCloseTo(-6.902, 6);
		expect(pointAlong(line, 9999)).toEqual(line[2]);
		expect(pointAlong([line[1]], 50)).toEqual(line[1]);
	});
});

describe('DemoDrive', () => {
	it('drives to the destination and waits there', () => {
		const d = new DemoDrive();
		expect(d.at(null, 0, true)).toBeNull();
		expect(d.at(leg('a', 111.32), 1000, true)).toEqual(line[0]);
		expect(d.at(leg('a', 111.32), 3000, true)![1]).toBeLessThan(-6.9);
		// The whole way goes on to other stops.
		expect(d.at(leg('a', 111.32), 60_000, true)![1]).toBeCloseTo(-6.901, 6);
	});

	it('keeps its way when it is asked again, and leaves for the next stop', () => {
		const d = new DemoDrive();
		d.at(leg('a', 222.64), 0, true);
		const again: [number, number][] = [line[1], line[2]];
		expect(d.at(leg('a', 111.32, again), 4000, true)![1]).toBeCloseTo(-6.9 - 100 / 111_320, 6);
		expect(d.at(null, 60_000, true)![1]).toBeCloseTo(-6.902, 6);
		expect(d.at(leg('b', 100, again), 61_000, true)).toEqual(line[1]);
	});

	it('stands still after a delivery until the driver heads to the next stop', () => {
		const d = new DemoDrive();
		const next: [number, number][] = [line[1], line[2]];
		// Before the first one: where the way starts.
		expect(d.at(leg('a', 222.64), 0, false)).toEqual(line[0]);
		d.at(leg('a', 222.64), 1000, true);
		const there = d.at(leg('a', 222.64), 5000, true);
		expect(d.at(null, 6000, false)).toEqual(there);
		expect(d.at(leg('b', 100, next), 60_000, false)).toEqual(there);
		expect(d.at(leg('b', 100, next), 61_000, true)).toEqual(line[1]);
		expect(d.at(leg('b', 100, next), 63_000, true)![1]).toBeLessThan(line[1][1]);
	});
});
