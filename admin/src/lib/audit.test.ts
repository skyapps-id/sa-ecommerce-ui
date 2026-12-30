import { describe, expect, it } from 'vitest';
import { auditAction, auditField, auditHref, auditValue, deviceName } from './audit';
import { en } from './i18n/en';
import { id } from './i18n/id';

describe('auditHref', () => {
	it.each([
		['order.ship', 'order', 'SA-1', '/orders/SA-1'],
		['product.update', 'product', '01a', '/products/01a'],
		['product.delete', 'product', '01a', undefined],
		['settings.update_seo', 'settings', '', undefined],
		['auth.login', 'auth', '', undefined]
	])('%s', (action, entity, entity_id, want) => {
		expect(auditHref({ action, entity, entity_id })).toBe(want);
	});
});

describe('auditAction', () => {
	it.each([
		['product.update', 'product', 'Mengubah produk'],
		['auth.login_failed', 'auth', 'Gagal masuk'],
		['user.change_password', 'user', 'Mengganti password sendiri'],
		['thing.do_it', 'thing', 'Do it thing']
	])('%s', (action, entity, want) => {
		expect(auditAction({ action, entity }, id.audit)).toBe(want);
	});
});

describe('auditField', () => {
	it('names what it knows and keeps the rest readable', () => {
		expect(auditField('variants.SKU-1.price', id.audit)).toBe('Varian › SKU-1 › Harga');
		expect(auditField('unit_cost', en.audit)).toBe('Unit cost');
		expect(auditField('items.1.qty', en.audit)).toBe('Items › 1 › Quantity');
	});
});

describe('auditValue', () => {
	it.each([
		['name', null, '-'],
		['name', '', '-'],
		['is_active', true, 'Ya'],
		['price', '199000', 'Rp 199.000'],
		['tax_rate', '11', '11'],
		['status', 'posted', 'Diposting'],
		['name', 'Kaos', 'Kaos']
	])('%s %j', (field, value, want) => {
		expect(auditValue(field, value, id.audit, 'id').replaceAll('\u00a0', ' ')).toBe(want);
	});

	it('shows dates in the language', () => {
		expect(auditValue('date', '2026-12-30', id.audit, 'id')).toMatch(/30 Des/);
	});
});

it.each([
	['Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Chrome/150.0 Safari/537.36', 'Chrome, macOS'],
	['Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) Version/19 Safari/604.1', 'Safari, iOS'],
	['curl/8.7', 'curl/8.7'],
	['', '']
])('device of %s', (agent, want) => expect(deviceName(agent)).toBe(want));
