import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FALLBACK_MS, watchOrder } from './order-events';

class FakeSource extends EventTarget {
	static readonly CONNECTING = 0;
	static readonly OPEN = 1;
	static readonly CLOSED = 2;
	static all: FakeSource[] = [];
	readyState = 0;
	constructor(readonly url: string) {
		super();
		FakeSource.all.push(this);
	}
	close() {
		this.readyState = 2;
	}
	open() {
		this.readyState = 1;
		this.dispatchEvent(new Event('open'));
	}
}

const doc = Object.assign(new EventTarget(), { visibilityState: 'visible' });
function show(state: 'visible' | 'hidden') {
	doc.visibilityState = state;
	doc.dispatchEvent(new Event('visibilitychange'));
}

describe('watchOrder', () => {
	beforeEach(() => {
		vi.useFakeTimers();
		FakeSource.all = [];
		doc.visibilityState = 'visible';
		vi.stubGlobal('EventSource', FakeSource);
		vi.stubGlobal('document', doc);
	});
	afterEach(() => {
		vi.useRealTimers();
		vi.unstubAllGlobals();
	});

	it('looks when the stream opens and on every change', () => {
		const look = vi.fn();
		const stop = watchOrder('SA-1/2', look);
		const [s] = FakeSource.all;
		expect(s.url).toBe('/api/orders/SA-1%2F2/events');
		s.open();
		s.dispatchEvent(new Event('change'));
		expect(look).toHaveBeenCalledTimes(2);
		vi.advanceTimersByTime(FALLBACK_MS * 3);
		expect(look).toHaveBeenCalledTimes(2);
		stop();
		expect(s.readyState).toBe(2);
	});

	it('holds no stream while the tab is hidden', () => {
		const look = vi.fn();
		const stop = watchOrder('A', look);
		show('hidden');
		expect(FakeSource.all[0].readyState).toBe(2);
		vi.advanceTimersByTime(FALLBACK_MS * 2);
		expect(look).not.toHaveBeenCalled();
		show('visible');
		expect(FakeSource.all).toHaveLength(2);
		stop();
		show('hidden');
		show('visible');
		expect(FakeSource.all).toHaveLength(2);
	});

	it('looks now and then while the stream is down, and opens it again', () => {
		const look = vi.fn();
		const stop = watchOrder('A', look);
		FakeSource.all[0].readyState = 2;
		vi.advanceTimersByTime(FALLBACK_MS);
		expect(look).toHaveBeenCalledTimes(1);
		expect(FakeSource.all).toHaveLength(2);
		stop();
	});
});
