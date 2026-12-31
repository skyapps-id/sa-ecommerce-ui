<script lang="ts">
	import { tick } from 'svelte';
	import { goto } from '$app/navigation';
	import { createQuery, useQueryClient } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import TriangleAlertIcon from '@lucide/svelte/icons/triangle-alert';
	import type {
		DiscountKind,
		PaymentType,
		Product,
		Purchase,
		StockRow,
		TaxMode
	} from '@sa-ecommerce/api';
	import * as AlertDialog from '@sa-ecommerce/ui/components/ui/alert-dialog/index.js';
	import * as Dialog from '@sa-ecommerce/ui/components/ui/dialog/index.js';
	import { Badge } from '@sa-ecommerce/ui/components/ui/badge/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { Label } from '@sa-ecommerce/ui/components/ui/label/index.js';
	import { Skeleton } from '@sa-ecommerce/ui/components/ui/skeleton/index.js';
	import { Textarea } from '@sa-ecommerce/ui/components/ui/textarea/index.js';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import DocSummary from '#lib/components/stock/DocSummary.svelte';
	import VariantPicker from '#lib/components/stock/VariantPicker.svelte';
	import ViewCell from '#lib/components/stock/ViewCell.svelte';
	import ViewField from '#lib/components/stock/ViewField.svelte';
	import PurchaseLineRow from './PurchaseLineRow.svelte';
	import PayDialog from './PayDialog.svelte';
	import SupplierDialog from './SupplierDialog.svelte';
	import { useBranches, useWarehouseNames } from '#lib/branches.svelte.js';
	import { api, ApiError, errorMessage, fieldErrors } from '@sa-ecommerce/ui/api.js';
	import { formatDateTime, formatRupiah } from '@sa-ecommerce/ui/format.js';
	import {
		LINE_GRID,
		newPurchaseLine,
		payBadge,
		purchaseBadge,
		purchaseLineFrom,
		readyToPrice,
		toPurchaseInput,
		type PurchaseForm
	} from '#lib/purchasing.js';
	import {
		decimalInput,
		formatCost,
		formatDate,
		formatQty,
		nativeSelect,
		todayJakarta
	} from '#lib/stock.js';
	import { bumpLine, unitsOf } from '#lib/stockdocs.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';
	import { may } from '#lib/session.svelte.js';

	interface Props {
		/** Empty for a new purchase. */
		id?: string;
	}

	let { id = '' }: Props = $props();

	const queryClient = useQueryClient();
	const m = $derived(t());
	const mp = $derived(m.purchasing);
	const TAX_MODES: TaxMode[] = ['none', 'excluded', 'included'];
	const PAYMENT_TYPES: PaymentType[] = ['cash', 'credit'];
	const DISCOUNT_KINDS: DiscountKind[] = ['amount', 'percent'];

	const warehousesQ = createQuery(() => ({
		queryKey: ['inventory', 'warehouses'],
		queryFn: () => api.admin.inventory.warehouses()
	}));
	const warehouses = $derived((warehousesQ.data ?? []).filter((w) => w.is_active));
	const suppliersQ = createQuery(() => ({
		queryKey: ['purchasing', 'suppliers', 'active'],
		queryFn: () => api.admin.purchasing.suppliers.list({ active: true, limit: 100 })
	}));
	const suppliers = $derived(suppliersQ.data?.list ?? []);
	const branches = useBranches();
	const warehouseName = useWarehouseNames();
	const accountsQ = createQuery(() => ({
		queryKey: ['cash', 'accounts', 'active'],
		queryFn: () => api.admin.cash.list({ active: true })
	}));
	const accounts = $derived((accountsQ.data ?? []).filter((a) => a.is_active));
	const taxQ = createQuery(() => ({
		queryKey: ['purchasing', 'tax'],
		queryFn: () => api.admin.purchasing.tax()
	}));

	const docQ = createQuery(() => ({
		queryKey: ['purchasing', 'purchase', id],
		queryFn: () => api.admin.purchasing.purchases.get(id),
		enabled: !!id
	}));
	const doc = $derived(docQ.data);
	const editable = $derived((!id || doc?.status === 'draft') && may('purchase.manage'));

	let f = $state<PurchaseForm>({
		supplierId: '',
		invoiceNo: '',
		warehouseId: '',
		date: todayJakarta(),
		paymentType: 'cash',
		cashAccountId: '',
		dueDate: '',
		taxMode: 'none',
		taxInvoice: '',
		discountKind: 'amount',
		discount: '',
		shipping: '',
		notes: '',
		lines: []
	});
	let errors = $state<Record<string, string>>({});
	let filledFrom = '';
	let busy = $state(false);

	const products = new Map<string, Promise<Product | undefined>>();
	function productOf(productId: string): Promise<Product | undefined> {
		let p = products.get(productId);
		if (!p) {
			p = api.admin.products.get(productId).catch(() => undefined);
			products.set(productId, p);
		}
		return p;
	}

	$effect(() => {
		if (!id && !f.warehouseId && warehouses.length) {
			f.warehouseId = (warehouses.find((w) => w.is_online) ?? warehouses[0]).id;
		}
	});
	// The warehouse's branch pays from its own cash, until somebody picks another.
	let suggested = '';
	$effect(() => {
		const home = warehouses.find((w) => w.id === f.warehouseId)?.branch_id;
		if (!home || !accounts.length || (f.cashAccountId && f.cashAccountId !== suggested)) return;
		const own = accounts.filter((a) => a.is_system);
		suggested = (own.find((a) => a.branch_id === home) ?? own[0] ?? accounts[0]).id;
		f.cashAccountId = suggested;
	});

	$effect(() => {
		const d = doc;
		if (!d || filledFrom === `${d.id}:${d.status}`) return;
		filledFrom = `${d.id}:${d.status}`;
		if (d.status !== 'draft') return;
		f.supplierId = d.supplier_id ?? '';
		f.invoiceNo = d.supplier_invoice_no;
		f.warehouseId = d.warehouse_id;
		f.date = d.business_date;
		f.paymentType = d.payment_type;
		if (d.cash_account_id) f.cashAccountId = d.cash_account_id;
		f.dueDate = d.due_date ?? '';
		f.taxMode = d.tax_mode;
		f.taxInvoice = d.tax_invoice_amount ?? '';
		f.discountKind = d.discount_kind;
		f.discount = Number(d.discount_value) ? d.discount_value : '';
		f.shipping = Number(d.shipping_amount) ? d.shipping_amount : '';
		f.notes = d.notes;
		void Promise.all(
			d.lines.map(async (l) => {
				const p = await productOf(l.item.product_id);
				return purchaseLineFrom(
					l,
					unitsOf(p, l.variant_id, l.item.unit_code),
					p?.variants.find((x) => x.id === l.variant_id)?.last_purchase_cost ?? null
				);
			})
		).then((ls) => (f.lines = ls));
	});

	async function add(row: StockRow, scanned = false) {
		const p = await productOf(row.product_id);
		if (scanned && bumpLine(f.lines, row.variant_id)) return;
		const v = p?.variants.find((x) => x.id === row.variant_id);
		const line = newPurchaseLine(
			row,
			unitsOf(p, row.variant_id, row.unit_code),
			v?.last_purchase_cost ?? null
		);
		if (scanned) line.qty = '1';
		f.lines.push(line);
		// Scanning goes on with the next code; an item picked by hand needs its quantity.
		if (scanned) return;
		await tick();
		document.getElementById(`pl-${line.key}-qty`)?.focus();
	}

	// Live pricing: the server computes exactly what posting would.
	let preview = $state<Purchase | null>(null);
	let pricing = $state(false);
	const canPrice = $derived(
		editable &&
			!!f.warehouseId &&
			readyToPrice(f.lines) &&
			(f.paymentType === 'cash' ? !!f.cashAccountId : !!f.supplierId)
	);
	$effect(() => {
		if (!canPrice) {
			preview = null;
			return;
		}
		const body = toPurchaseInput(f);
		const timer = setTimeout(async () => {
			pricing = true;
			try {
				preview = await api.admin.purchasing.purchases.calculate(body);
			} catch {
				preview = null;
			} finally {
				pricing = false;
			}
		}, 400);
		return () => clearTimeout(timer);
	});

	const supplier = $derived(suppliers.find((s) => s.id === f.supplierId));
	const pkp = $derived(taxQ.data?.tax_enabled ?? false);

	function localErrors(e: unknown): Record<string, string> {
		const out: Record<string, string> = {};
		for (const key of Object.keys(fieldErrors(e))) {
			const field = key.replace(/^.*\./, '');
			out[key] = key.startsWith('lines[')
				? (mp.lineErrors[field] ?? mp.lineFallback)
				: (mp.fieldErrors[field] ?? m.fields.fallback);
		}
		return out;
	}

	async function save(): Promise<Purchase | null> {
		errors = {};
		try {
			const body = toPurchaseInput(f);
			const saved = id
				? await api.admin.purchasing.purchases.update(id, body)
				: await api.admin.purchasing.purchases.create(body);
			queryClient.setQueryData(['purchasing', 'purchase', saved.id], saved);
			void queryClient.invalidateQueries({ queryKey: ['purchasing', 'purchases'] });
			return saved;
		} catch (e) {
			errors = localErrors(e);
			toast.error(errorMessage(e));
			return null;
		}
	}

	async function saveDraft() {
		busy = true;
		const saved = await save();
		busy = false;
		if (!saved) return;
		toast.success(mp.saved);
		if (!id) await goto(`/purchases/${saved.id}`, { replaceState: true });
	}

	let picker = $state<ReturnType<typeof VariantPicker>>();
	let supplierOpen = $state(false);
	let postOpen = $state(false);
	let cancelOpen = $state(false);
	let deleteOpen = $state(false);
	let voidOpen = $state(false);
	let voidReason = $state('');
	let payOpen = $state(false);

	function refreshAll() {
		void queryClient.invalidateQueries({ queryKey: ['purchasing'] });
		void queryClient.invalidateQueries({ queryKey: ['inventory'] });
		void queryClient.invalidateQueries({ queryKey: ['products'] });
		void queryClient.invalidateQueries({ queryKey: ['cash'] });
	}

	async function post() {
		busy = true;
		let saved: Purchase | null = null;
		try {
			saved = await save();
			if (!saved) return;
			const posted = await api.admin.purchasing.purchases.post(saved.id);
			filledFrom = '';
			queryClient.setQueryData(['purchasing', 'purchase', posted.id], posted);
			refreshAll();
			toast.success(mp.posted(posted.number ?? ''));
			if (!id) await goto(`/purchases/${posted.id}`, { replaceState: true });
		} catch (e) {
			errors = localErrors(e);
			toast.error(errorMessage(e));
			if (!id && saved) await goto(`/purchases/${saved.id}`, { replaceState: true });
		} finally {
			busy = false;
			postOpen = false;
		}
	}

	async function run(action: 'cancel' | 'remove' | 'void') {
		busy = true;
		try {
			if (action === 'remove') {
				await api.admin.purchasing.purchases.remove(id);
				void queryClient.invalidateQueries({ queryKey: ['purchasing', 'purchases'] });
				toast.success(mp.deleted);
				await goto('/purchases');
				return;
			}
			const d =
				action === 'cancel'
					? await api.admin.purchasing.purchases.cancel(id)
					: await api.admin.purchasing.purchases.void(id, voidReason.trim());
			filledFrom = '';
			queryClient.setQueryData(['purchasing', 'purchase', id], d);
			refreshAll();
			toast.success(action === 'cancel' ? mp.cancelled : mp.voided);
		} catch (e) {
			toast.error(errorMessage(e));
		} finally {
			busy = false;
			cancelOpen = deleteOpen = voidOpen = false;
		}
	}

	function dupWarning(w: string): string {
		const at = w.indexOf(' used in ');
		return at >= 0 ? mp.dupInvoice(w.slice(at + 9)) : w;
	}

	const title = $derived(
		!id ? mp.newTitle : doc ? mp.title1(doc.number ?? m.stockDocs.draftNumber) : mp.title
	);
	const notFound = $derived(
		docQ.isError && docQ.error instanceof ApiError && docQ.error.status === 404
	);
	// A rough subtotal while the server cannot price yet (qty × price − line discount).
	const estimate = $derived(
		f.lines.reduce((sum, l) => {
			const gross = Math.round(
				(Number(decimalInput(l.qty)) || 0) * (Number(decimalInput(l.price)) || 0)
			);
			const d = Number(decimalInput(l.discount)) || 0;
			return (
				sum +
				Math.max(0, gross - (l.discountKind === 'percent' ? Math.round((gross * d) / 100) : d))
			);
		}, 0)
	);
	const whyNoPrice = $derived(
		f.lines.length === 0
			? mp.noLines
			: !readyToPrice(f.lines)
				? mp.previewHint
				: f.paymentType === 'credit' && !f.supplierId
					? mp.needSupplier
					: f.paymentType === 'cash' && !f.cashAccountId
						? mp.needAccount
						: pricing
							? mp.calculating
							: ''
	);
	const today = todayJakarta();
	const VIEW_GRID = 'md:grid md:grid-cols-[minmax(0,1fr)_5rem_5rem_6rem_8rem_7rem_8rem] md:gap-2';
	const discountText = (kind: string, value: string) =>
		!Number(value)
			? ''
			: kind === 'percent'
				? `${formatQty(value, locale.current)}%`
				: formatRupiah(value);
	const total = $derived(preview?.total_amount ?? String(estimate));
	const account = $derived(accounts.find((a) => a.id === f.cashAccountId));
	// Only physical cash cannot go below zero (server RFC 0012).
	const short = $derived(account?.type === 'cash' && Number(account.balance) < Number(total));
</script>

<PageHeader {title} back={{ href: '/purchases', label: mp.back }} />

{#if id && docQ.isPending}
	<Skeleton class="h-64 w-full" />
{:else if id && docQ.isError}
	<p class="text-destructive">{notFound ? mp.notFound : errorMessage(docQ.error)}</p>
{:else if editable}
	<div class="space-y-4">
		<section class="rounded-xl border bg-card p-4 shadow-xs" aria-label={mp.supplier}>
			{#if doc}
				<div class="mb-3">
					<Badge variant={purchaseBadge[doc.status]}>{mp.status[doc.status]}</Badge>
				</div>
			{/if}
			<div class="grid gap-x-4 gap-y-3 sm:grid-cols-2 lg:grid-cols-4">
				<div class="space-y-1.5">
					<Label for="pur-supplier">{mp.supplier}</Label>
					<div class="flex gap-2">
						<select
							id="pur-supplier"
							bind:value={f.supplierId}
							class={cn(nativeSelect, 'w-full min-w-0 flex-1')}
							aria-invalid={!!errors.supplier_id}
						>
							<option value="">{mp.noSupplier}</option>
							{#each suppliers as s (s.id)}<option value={s.id}>{s.name}</option>{/each}
						</select>
						{#if may('supplier.manage')}
							<Button
								variant="outline"
								size="icon"
								class="shrink-0"
								aria-label={m.suppliers.add}
								title={m.suppliers.add}
								onclick={() => (supplierOpen = true)}
							>
								<PlusIcon aria-hidden="true" />
							</Button>
						{/if}
					</div>
					{@render fieldError('supplier_id')}
				</div>
				<div class="space-y-1.5">
					<Label for="pur-invoice">{mp.invoiceNo}</Label>
					<Input id="pur-invoice" bind:value={f.invoiceNo} maxlength={64} />
				</div>
				<div class="space-y-1.5">
					<Label for="pur-date">{mp.date}</Label>
					<Input id="pur-date" type="date" bind:value={f.date} max={today} />
				</div>
				<div class="space-y-1.5">
					<Label for="pur-warehouse">{mp.warehouseTo}</Label>
					<select id="pur-warehouse" bind:value={f.warehouseId} class={cn(nativeSelect, 'w-full')}>
						{#each warehouses as w (w.id)}<option value={w.id}>{branches.place(w)}</option>{/each}
					</select>
				</div>

				<div class="space-y-1.5">
					<Label for="pur-payment">{mp.paymentType}</Label>
					<select id="pur-payment" bind:value={f.paymentType} class={cn(nativeSelect, 'w-full')}>
						{#each PAYMENT_TYPES as pt (pt)}<option value={pt}>{mp.paymentTypes[pt]}</option>{/each}
					</select>
				</div>
				<div class="space-y-1.5">
					<Label for="pur-due">{mp.dueDate}</Label>
					{#if f.paymentType === 'credit'}
						<Input
							id="pur-due"
							type="date"
							bind:value={f.dueDate}
							min={f.date}
							aria-invalid={!!errors.due_date}
							aria-describedby="pur-due-hint"
						/>
						<p
							id="pur-due-hint"
							class={cn('text-xs', errors.due_date ? 'text-destructive' : 'text-muted-foreground')}
						>
							{errors.due_date
								? mp.fieldErrors.due_date
								: preview?.due_date && !f.dueDate
									? `${mp.dueOn(formatDate(preview.due_date, locale.current))}${supplier ? ` · ${m.suppliers.termN(supplier.payment_term_days)}` : ''}`
									: mp.dueHint}
						</p>
					{:else}
						<Input id="pur-due" type="date" value="" disabled />
					{/if}
				</div>
				<div class="space-y-1.5">
					<Label for="pur-tax">{mp.taxMode}</Label>
					<select id="pur-tax" bind:value={f.taxMode} class={cn(nativeSelect, 'w-full')}>
						{#each TAX_MODES as tm (tm)}<option value={tm}>{mp.taxModes[tm]}</option>{/each}
					</select>
					{#if f.taxMode !== 'none'}
						<p class="text-xs text-muted-foreground">
							{taxQ.data ? `${taxQ.data.purchase_tax_rate}% · ` : ''}{pkp ? mp.pkp : mp.notPkp}
						</p>
					{/if}
				</div>
				<div class="space-y-1.5">
					<Label for="pur-taxinv">{mp.taxInvoice}</Label>
					{#if f.taxMode === 'none'}
						<Input id="pur-taxinv" value="" disabled />
					{:else}
						<Input
							id="pur-taxinv"
							inputmode="numeric"
							bind:value={f.taxInvoice}
							placeholder={mp.optional}
							title={mp.taxInvoiceHint}
							class="text-right font-mono"
						/>
					{/if}
				</div>

				<div class="space-y-1.5">
					<Label for="pur-ship" title={mp.shippingHint}>{mp.shipping}</Label>
					<Input
						id="pur-ship"
						inputmode="numeric"
						bind:value={f.shipping}
						placeholder="0"
						title={mp.shippingHint}
						class="text-right font-mono"
					/>
				</div>
				<div class="space-y-1.5">
					<Label for="pur-disc">{mp.discount}</Label>
					<div class="flex">
						<Input
							id="pur-disc"
							inputmode="decimal"
							bind:value={f.discount}
							placeholder="0"
							class="rounded-r-none text-right font-mono"
						/>
						<select
							bind:value={f.discountKind}
							aria-label="{mp.discount} Rp/%"
							class={cn(
								nativeSelect,
								'w-17 shrink-0 rounded-l-none border-l-0 bg-muted/40 text-muted-foreground'
							)}
						>
							{#each DISCOUNT_KINDS as k (k)}
								<option value={k}>{k === 'amount' ? 'Rp' : '%'}</option>
							{/each}
						</select>
					</div>
				</div>
				<div class="space-y-1.5 sm:col-span-2">
					<Label for="pur-notes">{mp.notes}</Label>
					<Input id="pur-notes" bind:value={f.notes} maxlength={500} />
				</div>
			</div>
		</section>

		<section class="space-y-4 rounded-xl border bg-card p-4 shadow-xs" aria-label={mp.lines}>
			<VariantPicker bind:this={picker} warehouseId={f.warehouseId} onpick={add} disabled={busy} />
			{#if f.lines.length === 0}
				<p class="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
					{mp.noLines}
				</p>
			{:else}
				<div class="rounded-lg border">
					<div
						class={cn(
							'hidden border-b px-3 py-2 text-sm font-medium text-muted-foreground',
							LINE_GRID
						)}
						aria-hidden="true"
					>
						<span>{mp.item}</span>
						<span class="text-right">{mp.qty}</span>
						<span class="text-right">{mp.bonus}</span>
						<span>{mp.unit}</span>
						<span class="text-right">{mp.price}</span>
						<span class="text-right">{mp.lineDiscount}</span>
						<span class="text-right">{mp.amount}</span>
						<span></span>
					</div>
					<ul>
						{#each f.lines as line, i (line.key)}
							<PurchaseLineRow
								bind:line={f.lines[i]}
								index={i}
								priced={preview?.lines[i]}
								{errors}
								onremove={() => f.lines.splice(i, 1)}
								ondone={() => picker?.focus()}
							/>
						{/each}
					</ul>
				</div>
			{/if}
			{#if errors.lines}<p class="text-sm text-destructive">{errors.lines}</p>{/if}
		</section>

		<section
			class="ml-auto w-full rounded-xl border bg-card shadow-xs md:max-w-md"
			aria-labelledby="pur-summary"
		>
			<div class="space-y-3 p-4" aria-live="polite">
				<h2 id="pur-summary" class="font-semibold">{mp.summary}</h2>
				{#if preview}
					{@render totals(preview)}
					<p class="text-xs text-muted-foreground">{mp.costNote}</p>
				{:else}
					<dl class="space-y-1.5 text-sm">
						<div class="flex justify-between gap-2">
							<dt class="text-muted-foreground">{mp.subtotal}</dt>
							<dd class="tabular-nums">{formatRupiah(String(estimate))}</dd>
						</div>
						<div class="flex justify-between gap-2 border-t pt-2 text-base font-semibold">
							<dt>
								{mp.total}
								<span class="text-xs font-normal text-muted-foreground">({mp.estimate})</span>
							</dt>
							<dd class="tabular-nums">{formatRupiah(String(estimate))}</dd>
						</div>
					</dl>
					{#if whyNoPrice}<p class="text-xs text-muted-foreground">{whyNoPrice}</p>{/if}
				{/if}
				{#each preview?.warnings ?? [] as w (w)}
					<p class="flex gap-2 rounded-md bg-warning/10 p-2 text-xs text-warning-text">
						<TriangleAlertIcon class="size-4 shrink-0" aria-hidden="true" />{dupWarning(w)}
					</p>
				{/each}
			</div>
			<div class="flex flex-wrap items-center justify-end gap-2 border-t p-4">
				{#if id}
					<Button variant="ghost" disabled={busy} onclick={() => (cancelOpen = true)}>
						{mp.cancelDoc}
					</Button>
					<Button
						variant="ghost"
						class="text-destructive hover:text-destructive"
						disabled={busy}
						onclick={() => (deleteOpen = true)}
					>
						{mp.deleteDoc}
					</Button>
				{/if}
				<Button variant="outline" onclick={saveDraft} disabled={busy || f.lines.length === 0}>
					{mp.saveDraft}
				</Button>
				<Button onclick={() => (postOpen = true)} disabled={busy || f.lines.length === 0}>
					{mp.post}
				</Button>
			</div>
		</section>
	</div>

	<SupplierDialog bind:open={supplierOpen} onsaved={(s) => (f.supplierId = s.id)} />
{:else if doc}
	{@render detail(doc)}
{/if}

{#snippet fieldError(field: string)}
	{#if errors[field]}<p class="text-xs text-destructive">{errors[field]}</p>{/if}
{/snippet}

{#snippet totals(p: Purchase)}
	<dl class="space-y-1.5 text-sm">
		<div class="flex justify-between gap-2">
			<dt class="text-muted-foreground">{mp.subtotal}</dt>
			<dd class="tabular-nums">{formatRupiah(p.subtotal_amount)}</dd>
		</div>
		{#if Number(p.discount_amount)}
			<div class="flex justify-between gap-2">
				<dt class="text-muted-foreground">{mp.discountTotal}</dt>
				<dd class="tabular-nums">−{formatRupiah(p.discount_amount)}</dd>
			</div>
		{/if}
		{#if Number(p.shipping_amount)}
			<div class="flex justify-between gap-2">
				<dt class="text-muted-foreground">{mp.shipping}</dt>
				<dd class="tabular-nums">{formatRupiah(p.shipping_amount)}</dd>
			</div>
		{/if}
		{#if p.tax_mode !== 'none'}
			<div class="flex justify-between gap-2">
				<dt class="text-muted-foreground">
					{mp.taxTotal}{p.tax_mode === 'included' ? ` (${mp.taxModes.included.toLowerCase()})` : ''}
				</dt>
				<dd class="tabular-nums">{formatRupiah(p.tax_amount)}</dd>
			</div>
			{#if Number(p.tax_adjustment)}
				<div class="flex justify-between gap-2 text-xs">
					<dt class="text-muted-foreground">{mp.taxAdjustment}</dt>
					<dd class="tabular-nums">{formatRupiah(p.tax_adjustment)}</dd>
				</div>
			{/if}
		{/if}
		<div class="flex justify-between gap-2 border-t pt-2 text-base font-semibold">
			<dt>{mp.total}</dt>
			<dd class="tabular-nums">{formatRupiah(p.total_amount)}</dd>
		</div>
		{#if p.status === 'posted' && p.payment_type === 'credit'}
			<div class="flex justify-between gap-2">
				<dt class="text-muted-foreground">{mp.paid}</dt>
				<dd class="tabular-nums">{formatRupiah(p.paid_amount)}</dd>
			</div>
			<div class="flex justify-between gap-2 font-medium">
				<dt>{mp.remaining}</dt>
				<dd class="tabular-nums">
					{formatRupiah(String(Number(p.total_amount) - Number(p.paid_amount)))}
				</dd>
			</div>
		{/if}
	</dl>
{/snippet}

{#snippet detail(d: Purchase)}
	<div class="space-y-4">
		{#if d.price_alerts.length}
			<section
				class="rounded-xl border border-warning/40 bg-warning/5 p-4"
				aria-labelledby="alerts-title"
			>
				<h2 id="alerts-title" class="flex items-center gap-2 font-semibold text-warning-text">
					<TriangleAlertIcon class="size-4" aria-hidden="true" />{mp.alertsTitle}
				</h2>
				<p class="mt-1 text-sm text-muted-foreground">{mp.alertsBody}</p>
				<ul class="mt-3 divide-y rounded-lg border bg-card">
					{#each d.price_alerts as a (a.variant_id)}
						<li class="flex flex-wrap items-center justify-between gap-2 p-3 text-sm">
							<div class="min-w-0">
								<p class="font-medium">
									{a.product_name}{a.variant_label ? ` · ${a.variant_label}` : ''}
								</p>
								<p class="text-xs text-muted-foreground">
									{#if Number(a.price) < Number(a.new_cost)}
										<span class="text-destructive">{mp.alertBelowCost}</span> ·
									{/if}
									{#if a.old_cost}
										{mp.alertRose(
											formatCost(a.old_cost, locale.current),
											formatCost(a.new_cost, locale.current)
										)} ·
									{/if}
									{mp.sellPrice}
									{formatRupiah(a.price)} · {mp.newCost}
									{formatCost(a.new_cost, locale.current)}
								</p>
							</div>
							<Button variant="outline" size="sm" href="/products/{a.product_id}">
								{mp.editPrice}
							</Button>
						</li>
					{/each}
				</ul>
			</section>
		{/if}

		<section class="rounded-xl border bg-card p-4 shadow-xs" aria-label={mp.supplier}>
			<div class="mb-3 flex flex-wrap gap-2">
				<Badge variant={purchaseBadge[d.status]}>{mp.status[d.status]}</Badge>
				{#if d.status === 'posted'}
					<Badge variant={payBadge[d.pay_status]}>{mp.payStatus[d.pay_status]}</Badge>
					{#if d.payment_type === 'credit' && d.pay_status !== 'paid' && d.due_date && d.due_date < today}
						<Badge variant="destructive">{mp.overdue}</Badge>
					{/if}
				{/if}
			</div>
			<dl class="grid gap-x-4 gap-y-3 sm:grid-cols-2 lg:grid-cols-4">
				<ViewField
					label={mp.supplier}
					value={d.supplier_id ? d.supplier : mp.noSupplier}
					href={d.supplier_id ? `/purchases?supplier=${d.supplier_id}` : undefined}
				/>
				<ViewField label={mp.invoiceNo} value={d.supplier_invoice_no} />
				<ViewField label={mp.date} value={formatDate(d.business_date, locale.current)} />
				<ViewField label={mp.warehouseTo} value={warehouseName(d.warehouse_id, d.warehouse)} />
				<ViewField
					label={mp.paymentType}
					value={`${mp.paymentTypes[d.payment_type]}${d.cash_account ? ` · ${d.cash_account}` : ''}`}
				/>
				<ViewField
					label={mp.dueDate}
					value={d.due_date ? formatDate(d.due_date, locale.current) : ''}
				/>
				<ViewField label={mp.taxMode} value={mp.taxModes[d.tax_mode]} />
				<ViewField
					label={mp.taxInvoice}
					value={d.tax_invoice_amount ? formatRupiah(d.tax_invoice_amount) : ''}
					class="justify-end tabular-nums"
				/>
				<ViewField
					label={mp.shipping}
					value={formatRupiah(d.shipping_amount)}
					class="justify-end tabular-nums"
				/>
				<ViewField
					label={mp.discount}
					value={discountText(d.discount_kind, d.discount_value)}
					class="justify-end tabular-nums"
				/>
				<ViewField label={mp.notes} value={d.notes} wrapClass="sm:col-span-2" />
			</dl>
			<p class="mt-3 text-xs text-muted-foreground">
				{mp.createdBy}: {d.created_name}{d.posted_at
					? ` · ${mp.postedBy(d.posted_name, formatDateTime(d.posted_at, locale.current))}`
					: ''}
			</p>
			{#if d.voided_at}
				<p class="mt-1 text-xs text-destructive">
					{mp.voidedBy(d.voided_name, formatDateTime(d.voided_at, locale.current))}{d.void_reason
						? ` · ${d.void_reason}`
						: ''}
				</p>
			{/if}
		</section>

		<section class="rounded-xl border bg-card p-4 shadow-xs" aria-label={mp.lines}>
			<div class="rounded-lg border">
				<div
					class={cn(
						'hidden border-b px-3 py-2 text-sm font-medium text-muted-foreground',
						VIEW_GRID
					)}
					aria-hidden="true"
				>
					<span>{mp.item}</span>
					<span class="text-right">{mp.qty}</span>
					<span class="text-right">{mp.bonus}</span>
					<span>{mp.unit}</span>
					<span class="text-right">{mp.price}</span>
					<span class="text-right">{mp.lineDiscount}</span>
					<span class="text-right">{mp.amount}</span>
				</div>
				<ul>
					{#each d.lines as l (l.id)}
						<li class={cn('grid gap-1 border-b px-3 py-2.5 text-sm last:border-b-0', VIEW_GRID)}>
							<div class="min-w-0">
								<a href="/products/{l.item.product_id}" class="font-medium hover:underline">
									{l.item.product_name}{l.item.variant_label ? ` · ${l.item.variant_label}` : ''}
								</a>
								<p class="font-mono text-xs text-muted-foreground">
									{l.item.sku}{l.batch_code ? ` · ${l.batch_code}` : ''}{l.expiry_date
										? ` · exp ${formatDate(l.expiry_date, locale.current)}`
										: ''}
								</p>
								<p class="text-xs text-muted-foreground tabular-nums">
									{m.stockDocs.cost}: {formatCost(l.unit_cost_base, locale.current)}
								</p>
							</div>
							<ViewCell label={mp.qty}>{formatQty(l.qty, locale.current)}</ViewCell>
							<ViewCell label={mp.bonus}>
								{Number(l.bonus_qty) ? formatQty(l.bonus_qty, locale.current) : '-'}
							</ViewCell>
							<ViewCell label={mp.unit} left>{l.item.unit_code}</ViewCell>
							<ViewCell label={mp.price}>{formatCost(l.unit_price, locale.current)}</ViewCell>
							<ViewCell label={mp.lineDiscount}>
								{discountText(l.discount_kind, l.discount_value) || '-'}
							</ViewCell>
							<ViewCell label={mp.amount} class="font-medium">
								{formatRupiah(l.line_amount)}
							</ViewCell>
						</li>
					{/each}
				</ul>
			</div>
		</section>

		<div class="flex flex-col gap-4 md:flex-row md:items-start">
			<section
				class="min-w-0 flex-1 rounded-xl border bg-card p-4 shadow-xs"
				aria-labelledby="payments-title"
			>
				<h2 id="payments-title" class="font-semibold">{mp.payments}</h2>
				{#if d.payments.length === 0}
					<p class="mt-2 text-sm text-muted-foreground">{mp.noPayments}</p>
				{:else}
					<ul class="mt-2 divide-y text-sm">
						{#each d.payments as p (p.payment_id)}
							<li
								class={cn(
									'flex items-center justify-between gap-3 py-2',
									p.status === 'voided' && 'text-muted-foreground line-through'
								)}
							>
								<span>
									<a
										href="/supplier-payments?focus={p.payment_id}"
										class="font-mono font-medium hover:underline"
									>
										{p.number}
									</a>
									<span class="text-xs text-muted-foreground">
										· {formatDate(p.business_date, locale.current)} · {mp.methods[p.method]}
									</span>
								</span>
								<span class="tabular-nums">{formatRupiah(p.amount)}</span>
							</li>
						{/each}
					</ul>
				{/if}
			</section>
			{#snippet actions()}
				{#if may('purchase.void')}
					<Button
						variant="ghost"
						class="text-destructive hover:text-destructive"
						disabled={busy}
						onclick={() => {
							voidReason = '';
							voidOpen = true;
						}}
					>
						{mp.void}
					</Button>
				{/if}
				{#if d.supplier_id && may('purchase.manage')}
					<Button variant="outline" href="/purchase-returns/new?purchase={d.id}">
						{mp.makeReturn}
					</Button>
				{/if}
				{#if d.payment_type === 'credit' && d.pay_status !== 'paid' && may('purchase.pay')}
					<Button onclick={() => (payOpen = true)}>{mp.pay}</Button>
				{/if}
			{/snippet}
			<div class="w-full md:w-md md:max-w-[50%]">
				<DocSummary
					actions={d.status === 'posted' && may('purchase.void', 'purchase.manage', 'purchase.pay')
						? actions
						: undefined}
				>
					{@render totals(d)}
				</DocSummary>
			</div>
		</div>
	</div>

	{#if d.supplier_id}
		<PayDialog
			bind:open={payOpen}
			supplierId={d.supplier_id}
			purchaseId={d.id}
			onpaid={() => void docQ.refetch()}
		/>
	{/if}
{/snippet}

{#snippet confirm(
	open: boolean,
	setOpen: (v: boolean) => void,
	title: string,
	body: string,
	action: string,
	go: () => void,
	destructive: boolean
)}
	<AlertDialog.Root {open} onOpenChange={setOpen}>
		<AlertDialog.Content>
			<AlertDialog.Header>
				<AlertDialog.Title>{title}</AlertDialog.Title>
				<AlertDialog.Description>{body}</AlertDialog.Description>
			</AlertDialog.Header>
			<AlertDialog.Footer>
				<AlertDialog.Cancel disabled={busy}>{m.common.cancel}</AlertDialog.Cancel>
				<AlertDialog.Action
					disabled={busy}
					class={destructive ? 'bg-destructive text-white hover:bg-destructive/90' : ''}
					onclick={go}
				>
					{action}
				</AlertDialog.Action>
			</AlertDialog.Footer>
		</AlertDialog.Content>
	</AlertDialog.Root>
{/snippet}

{@render confirm(
	postOpen && f.paymentType === 'credit',
	(v) => (postOpen = v),
	mp.postTitle,
	mp.postBody,
	mp.post,
	post,
	false
)}

<Dialog.Root bind:open={() => postOpen && f.paymentType === 'cash', (v) => (postOpen = v)}>
	<Dialog.Content class="sm:max-w-md">
		<Dialog.Header>
			<Dialog.Title>{mp.payCashTitle}</Dialog.Title>
			<Dialog.Description>{mp.payCashBody}</Dialog.Description>
		</Dialog.Header>
		<form
			class="space-y-4"
			onsubmit={(e) => {
				e.preventDefault();
				void post();
			}}
		>
			<div class="flex items-baseline justify-between gap-2 rounded-lg border p-3">
				<span class="text-muted-foreground">{mp.total}</span>
				<span class="text-xl font-semibold tabular-nums">{formatRupiah(total)}</span>
			</div>
			<div class="space-y-1.5">
				<Label for="pur-account">{mp.cashAccount}</Label>
				<select
					id="pur-account"
					bind:value={f.cashAccountId}
					class={cn(nativeSelect, 'w-full')}
					aria-describedby="pur-account-hint"
				>
					{#each accounts as a (a.id)}
						<option value={a.id}>
							{a.name}{branches.known && a.branch ? ` · ${a.branch}` : ''}
						</option>
					{/each}
				</select>
				<p
					id="pur-account-hint"
					class={cn('text-xs', short ? 'text-destructive' : 'text-muted-foreground')}
				>
					{#if account}
						{mp.balance(formatRupiah(account.balance))}{short ? ` · ${mp.balanceShort}` : ''}
					{:else}{mp.needAccount}{/if}
				</p>
			</div>
			<Dialog.Footer>
				<Button type="button" variant="outline" disabled={busy} onclick={() => (postOpen = false)}>
					{m.common.cancel}
				</Button>
				<Button type="submit" disabled={busy || !f.cashAccountId || short}>{mp.postAndPay}</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>
{@render confirm(
	cancelOpen,
	(v) => (cancelOpen = v),
	mp.cancelTitle,
	mp.cancelBody,
	mp.cancelDoc,
	() => run('cancel'),
	true
)}
{@render confirm(
	deleteOpen,
	(v) => (deleteOpen = v),
	mp.deleteTitle,
	mp.deleteBody,
	mp.deleteDoc,
	() => run('remove'),
	true
)}

<Dialog.Root bind:open={voidOpen}>
	<Dialog.Content class="sm:max-w-md">
		<Dialog.Header>
			<Dialog.Title>{mp.voidTitle}</Dialog.Title>
			<Dialog.Description>{mp.voidBody}</Dialog.Description>
		</Dialog.Header>
		<form
			class="space-y-4"
			onsubmit={(e) => {
				e.preventDefault();
				void run('void');
			}}
		>
			<div class="space-y-1.5">
				<Label for="void-reason">{mp.voidReason}</Label>
				<Textarea
					id="void-reason"
					bind:value={voidReason}
					rows={2}
					maxlength={500}
					required
					placeholder={mp.voidReasonPlaceholder}
				/>
			</div>
			<Dialog.Footer>
				<Button type="button" variant="outline" onclick={() => (voidOpen = false)}>
					{m.common.cancel}
				</Button>
				<Button type="submit" variant="destructive" disabled={busy || !voidReason.trim()}>
					{mp.void}
				</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>
