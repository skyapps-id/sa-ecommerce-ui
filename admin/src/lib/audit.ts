import type { AuditLog, Locale } from '@sa-ecommerce/api';
import { formatDateTime, formatRupiah } from '@sa-ecommerce/ui/format.js';
import type { Messages } from './i18n/index';
import { formatDate } from './stock';

type Texts = Messages['audit'];

/** Where a changed document can be opened; the others have no page of their own. */
const PAGES: Record<string, string> = {
	order: '/orders',
	store_sale: '/store-sales',
	store_buyer: '/receivables',
	delivery_trip: '/delivery-trips',
	product: '/products',
	promotion: '/promotions',
	flash_sale: '/flash-sales',
	stock_adjustment: '/stock-adjustments',
	stock_transfer: '/stock-transfers',
	stock_opname: '/stock-opnames',
	purchase: '/purchases',
	purchase_return: '/purchase-returns',
	cash_account: '/cash-accounts',
	payout: '/payouts',
	reconciliation: '/bank-reconciliations',
	journal: '/journals',
	role: '/roles'
};

/** The page of the document a log is about; undefined when it is gone or has none. */
export function auditHref(log: Pick<AuditLog, 'action' | 'entity' | 'entity_id'>) {
	const page = PAGES[log.entity];
	if (!page || !log.entity_id || log.action.endsWith('.delete')) return undefined;
	return `${page}/${encodeURIComponent(log.entity_id)}`;
}

/** "unit_cost" -> "Unit cost". */
function spaced(code: string): string {
	const text = code.replaceAll('_', ' ').trim();
	return text.charAt(0).toUpperCase() + text.slice(1);
}

/** What was done: "Mengubah produk". Sign-ins and one's own password name no object. */
export function auditAction(log: Pick<AuditLog, 'action' | 'entity'>, m: Texts): string {
	const verb = log.action.slice(log.action.indexOf('.') + 1);
	const text = m.verbs[verb] ?? spaced(verb);
	if (log.entity === 'auth' || verb === 'change_password') return text;
	const entity = m.entities[log.entity] ?? spaced(log.entity);
	return `${text} ${entity.charAt(0).toLowerCase()}${entity.slice(1)}`;
}

/** "variants.SKU-1.price" -> "Varian › SKU-1 › Harga". */
export function auditField(path: string, m: Texts): string {
	return path
		.split('.')
		.map((part) => m.fields[part] ?? (/^[a-z][a-z_]*$/.test(part) ? spaced(part) : part))
		.join(' › ');
}

/** Fields in rupiah; everything else that looks like a number stays as it is. */
const MONEY =
	/(^|_)(price|amount|cost|total|subtotal|fee|balance|debt|debit|credit|spend|discount)$|^max_discount$/;

export function auditValue(field: string, value: unknown, m: Texts, locale: Locale): string {
	if (value === null || value === undefined || value === '') return '-';
	if (typeof value === 'boolean') return value ? m.yes : m.no;
	if (typeof value !== 'string') return JSON.stringify(value);
	const key = field.slice(field.lastIndexOf('.') + 1);
	if (/^\d{4}-\d\d-\d\dT\d\d:/.test(value)) return formatDateTime(value, locale);
	if (/^\d{4}-\d\d-\d\d$/.test(value)) return formatDate(value, locale);
	if (MONEY.test(key) && /^-?\d+(\.\d+)?$/.test(value)) return formatRupiah(value);
	return m.values[value] ?? value;
}

const BROWSERS: [RegExp, string][] = [
	[/Edg\//, 'Edge'],
	[/OPR\//, 'Opera'],
	[/Firefox\//, 'Firefox'],
	[/Chrome\//, 'Chrome'],
	[/Safari\//, 'Safari']
];
const SYSTEMS: [RegExp, string][] = [
	[/iPhone|iPad/, 'iOS'],
	[/Android/, 'Android'],
	[/Windows/, 'Windows'],
	[/Mac OS X/, 'macOS'],
	[/Linux/, 'Linux']
];

/** A user agent as people say it: "Chrome, macOS". One we do not know stays as it is. */
export function deviceName(agent: string): string {
	const find = (list: [RegExp, string][]) => list.find(([re]) => re.test(agent))?.[1];
	return [find(BROWSERS), find(SYSTEMS)].filter(Boolean).join(', ') || agent;
}
