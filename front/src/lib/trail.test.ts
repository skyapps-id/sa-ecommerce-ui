import { expect, it } from 'vitest';
import { follow } from './trail';

const line: [number, number][] = [
	[107.6, -6.9],
	[107.61, -6.9],
	[107.61, -6.91]
];

it('keeps the road the driver came along', () => {
	const a = follow(null, line);
	expect(a.passed).toEqual([]);
	const b = follow(a, [[107.605, -6.9], ...line.slice(1)]);
	expect(b.passed[0]).toEqual(line[0]);
	expect(b.passed.at(-1)![0]).toBeCloseTo(107.605, 5);
	// Standing still adds no road.
	expect(follow(b, b.line).passed.at(-1)).toEqual(b.passed.at(-1));
	const c = follow(b, [[107.61, -6.905], line[2]]);
	expect(c.passed).toContainEqual(line[1]);
});

it('draws a short detour and starts again after a lost signal', () => {
	const a = follow(null, line);
	expect(follow(a, [[107.602, -6.902], line[2]]).passed).toHaveLength(2);
	expect(follow(a, [[107.65, -6.95], line[2]]).passed).toEqual([]);
});

it('keeps the trail while no way is known', () => {
	const a = follow(follow(null, line), [[107.605, -6.9], ...line.slice(1)]);
	expect(follow(a, []).passed).toEqual(a.passed);
});
