import { expect, it } from 'vitest';
import { randomPassword } from './password';

it('makes passwords that differ and have no look-alikes', () => {
	const a = randomPassword();
	expect(a).toMatch(/^[a-km-np-zA-HJ-KM-NP-Z2-9]{12}$/);
	expect(randomPassword()).not.toBe(a);
});
