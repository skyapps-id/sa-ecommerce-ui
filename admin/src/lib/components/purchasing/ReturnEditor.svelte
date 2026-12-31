<script lang="ts">
	import { tick } from 'svelte';
	import { goto } from '$app/navigation';
	import { createQuery, useQueryClient } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import XIcon from '@lucide/svelte/icons/x';
	import type {
		Product,
		PurchaseLine,
		PurchaseReturn,
		PurchaseReturnInput,
		ReturnSettlement,
		StockRow
	} from '@sa-ecommerce/api';
	import * as AlertDialog from '@sa-ecommerce/ui/components/ui/alert-dialog/index.js';
	import { Badge } from '@sa-ecommerce/ui/components/ui/badge/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { Label } from '@sa-ecommerce/ui/components/ui/label/index.js';
	import { Skeleton } from '@sa-ecommerce/ui/components/ui/skeleton/index.js';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import DocSummary from '#lib/components/stock/DocSummary.svelte';
	import VariantPicker from '#lib/components/stock/VariantPicker.svelte';
	import ViewCell from '#lib/components/stock/ViewCell.svelte';
	import BranchSelect from '#lib/components/BranchSelect.svelte';
	import WarehouseSelect from '#lib/components/WarehouseSelect.svelte';
	import ViewField from '#lib/components/stock/ViewField.svelte';
	import ReturnBatchSelect from './ReturnBatchSelect.svelte';
	import { useWarehouseBranch, useWarehouseChoice } from '#lib/branches.svelte.js';
	import { api, ApiError, apiIn, errorMessage, fieldErrors } from '@sa-ecommerce/ui/api.js';
	import { formatDateTime, formatRupiah } from '@sa-ecommerce/ui/format.js';
	import {
		newReturnLine,
		RETURN_GRID,
		returnLineAmount,
		returnLineFrom,
		type ReturnLineDraft
	} from '#lib/purchasing.js';
	import {
		decimalInput,
		docBadge,
		formatCost,
		formatDate,
		formatQty,
		nativeSelect,
		stockName,
		todayJakarta
	} from '#lib/stock.js';
	import { bumpLine, unitsOf } from '#lib/stockdocs.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';
	import { may } from '#lib/session.svelte.js';

	interface Props {
		/** Empty for a new return. */
		id?: string;
		/** A posted purchase to start from (new returns only). */
		fromPurchase?: string;
	}

	let { id = '', fromPurchase = '' }: Props = $props();

	const queryClient = useQueryClient();
	const m = $derived(t());
	const mr = $derived(m.purchaseReturns);
	const md = $derived(m.stockDocs);
	const mp = $derived(m.purchasing);
	const SETTLEMENTS: ReturnSettlement[] = ['reduce_debt', 'cash_refund', 'replacement'];

	const suppliersQ = createQuery(() => ({
		queryKey: ['purchasing', 'suppliers', 'active'],
		queryFn: () => api.admin.purchasing.suppliers.list({ active: true, limit: 100 })
	}));
	const branchOf = useWarehouseBranch();

	const docQ = createQuery(() => ({
		queryKey: ['purchasing', 'return', id],
		queryFn: () => api.admin.purchasing.returns.get(id),
		enabled: !!id
	}));
	const doc = $derived(docQ.data);
	const editable = $derived((!id || doc?.status === 'draft') && may('purchase.manage'));

	let supplierId = $state('');
	let purchaseId = $state('');
	let warehouseId = $state('');
	let date = $state(todayJakarta());
	let settlement = $state<ReturnSettlement>('reduce_debt');
	let refundAccountId = $state('');
	let notes = $state('');
	let lines = $state<ReturnLineDraft[]>([]);
	let errors = $state<Record<string, string>>({});
	let filledFrom = '';
	let busy = $state(false);

	const from = useWarehouseChoice({
		get: () => warehouseId,
		set: (v) => (warehouseId = v),
		fill: () => !id && !fromPurchase
	});
	const accountsQ = createQuery(() => ({
		queryKey: ['cash', 'accounts', { branch: '', active: true }],
		queryFn: () => apiIn('').admin.cash.list({ active: true })
	}));
	/** What the document's branch pays from: its own accounts and the shared ones. */
	const accounts = $derived(
		(accountsQ.data ?? []).filter(
			(a) => a.is_active && (!a.branch_id || a.branch_id === from.branchId)
		)
	);
	const purchasesQ = createQuery(() => ({
		queryKey: ['purchasing', 'purchases', { supplierId, status: 'posted', branch: from.branchId }],
		queryFn: () =>
			apiIn(from.branchId).admin.purchasing.purchases.list({
				supplier_id: supplierId,
				status: ['posted'],
				limit: 50
			}),
		enabled: editable && !!supplierId
	}));
	const purchaseQ = createQuery(() => ({
		queryKey: ['purchasing', 'purchase', purchaseId],
		queryFn: () => api.admin.purchasing.purchases.get(purchaseId),
		enabled: editable && !!purchaseId
	}));
	const purchase = $derived(purchaseQ.data);

	const products = new Map<string, Promise<Product | undefined>>();
	function productOf(productId: string): Promise<Product | undefined> {
		let p = products.get(productId);
		if (!p) {
			p = api.admin.products.get(productId).catch(() => undefined);
			products.set(productId, p);
		}
		return p;
	}

	function pickBranch(v: string) {
		from.branchId = v;
		// It was a purchase of the other branch.
		purchaseId = '';
	}
	$effect(() => {
		if (accounts.length && !accounts.some((a) => a.id === refundAccountId)) {
			refundAccountId = (accounts.find((a) => a.type === 'bank') ?? accounts[0]).id;
		}
	});

	// Starting from a purchase: take its supplier and warehouse.
	let seeded = false;
	$effect(() => {
		if (id || !fromPurchase || seeded) return;
		seeded = true;
		purchaseId = fromPurchase;
	});
	$effect(() => {
		const p = purchase;
		if (!p || id || !fromPurchase || filledFrom === `p:${p.id}`) return;
		filledFrom = `p:${p.id}`;
		if (p.supplier_id) supplierId = p.supplier_id;
		warehouseId = p.warehouse_id;
	});

	$effect(() => {
		const d = doc;
		if (!d || filledFrom === `${d.id}:${d.status}`) return;
		filledFrom = `${d.id}:${d.status}`;
		if (d.status !== 'draft') return;
		supplierId = d.supplier_id;
		purchaseId = d.purchase_id ?? '';
		warehouseId = d.warehouse_id;
		date = d.business_date;
		settlement = d.settlement;
		if (d.refund_cash_account_id) refundAccountId = d.refund_cash_account_id;
		notes = d.notes;
		void Promise.all(
			d.lines.map(async (l) => {
				const p = await productOf(l.item.product_id);
				return returnLineFrom(l, unitsOf(p, l.variant_id, l.item.unit_code));
			})
		).then((ls) => (lines = ls));
	});

	async function add(row: StockRow, scanned = false) {
		const p = await productOf(row.product_id);
		if (scanned && bumpLine(lines, row.variant_id)) return;
		const line = newReturnLine(row, unitsOf(p, row.variant_id, row.unit_code));
		if (scanned) line.qty = '1';
		lines.push(line);
		if (!scanned) await focusQty(line.key);
	}

	async function focusQty(key: string) {
		await tick();
		document.getElementById(`rl-${key}-qty`)?.focus();
	}

	async function addFromPurchase(l: PurchaseLine) {
		const p = await productOf(l.item.product_id);
		const units = unitsOf(p, l.variant_id, l.item.unit_code);
		const key = `r-${l.id}-${lines.length}`;
		lines.push({
			key,
			variantId: l.variant_id,
			productId: l.item.product_id,
			label: stockName(l.item.product_name, l.item.variant_label),
			sku: l.item.sku,
			lotTracked: l.item.lot_tracked,
			units: units.some((u) => u.id === l.unit_id)
				? units
				: [{ id: l.unit_id, code: l.item.unit_code, factor: l.factor }, ...units],
			unitId: l.unit_id,
			qty: '',
			value: '',
			batchId: ''
		});
		await focusQty(key);
	}

	function input(): PurchaseReturnInput {
		const out: PurchaseReturnInput = {
			supplier_id: supplierId,
			warehouse_id: warehouseId,
			business_date: date,
			settlement,
			notes: notes.trim(),
			lines: lines.map((l) => {
				const line: PurchaseReturnInput['lines'][number] = {
					variant_id: l.variantId,
					qty: decimalInput(l.qty) || l.qty.trim()
				};
				if (l.unitId) line.unit_id = l.unitId;
				const v = decimalInput(l.value);
				if (v) line.unit_value = v;
				if (l.batchId) line.batch_id = l.batchId;
				return line;
			})
		};
		if (purchaseId) out.purchase_id = purchaseId;
		if (settlement === 'cash_refund') out.refund_cash_account_id = refundAccountId;
		return out;
	}

	function localErrors(e: unknown): Record<string, string> {
		const out: Record<string, string> = {};
		for (const key of Object.keys(fieldErrors(e))) {
			const field = key.replace(/^.*\./, '');
			out[key] = key.startsWith('lines[')
				? (mr.lineErrors[field] ?? mp.lineFallback)
				: (mr.fieldErrors[field] ?? m.fields.fallback);
		}
		return out;
	}

	async function save(): Promise<PurchaseReturn | null> {
		errors = {};
		try {
			const saved = id
				? await api.admin.purchasing.returns.update(id, input())
				: await api.admin.purchasing.returns.create(input());
			queryClient.setQueryData(['purchasing', 'return', saved.id], saved);
			void queryClient.invalidateQueries({ queryKey: ['purchasing', 'returns'] });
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
		toast.success(md.saved);
		if (!id) await goto(`/purchase-returns/${saved.id}`, { replaceState: true });
	}

	let postOpen = $state(false);
	let cancelOpen = $state(false);
	let deleteOpen = $state(false);

	async function post() {
		busy = true;
		let saved: PurchaseReturn | null = null;
		try {
			saved = await save();
			if (!saved) return;
			const posted = await api.admin.purchasing.returns.post(saved.id);
			filledFrom = '';
			queryClient.setQueryData(['purchasing', 'return', posted.id], posted);
			void queryClient.invalidateQueries({ queryKey: ['purchasing'] });
			void queryClient.invalidateQueries({ queryKey: ['inventory'] });
			void queryClient.invalidateQueries({ queryKey: ['cash'] });
			toast.success(md.posted(posted.number ?? ''));
			if (!id) await goto(`/purchase-returns/${posted.id}`, { replaceState: true });
		} catch (e) {
			errors = localErrors(e);
			toast.error(errorMessage(e));
			if (!id && saved) await goto(`/purchase-returns/${saved.id}`, { replaceState: true });
		} finally {
			busy = false;
			postOpen = false;
		}
	}

	async function run(action: 'cancel' | 'remove') {
		busy = true;
		try {
			if (action === 'remove') {
				await api.admin.purchasing.returns.remove(id);
				void queryClient.invalidateQueries({ queryKey: ['purchasing', 'returns'] });
				toast.success(md.deleted);
				await goto('/purchase-returns');
				return;
			}
			const d = await api.admin.purchasing.returns.cancel(id);
			filledFrom = '';
			queryClient.setQueryData(['purchasing', 'return', id], d);
			void queryClient.invalidateQueries({ queryKey: ['purchasing', 'returns'] });
			toast.success(md.cancelled);
		} catch (e) {
			toast.error(errorMessage(e));
		} finally {
			busy = false;
			cancelOpen = deleteOpen = false;
		}
	}

	const title = $derived(
		!id ? mr.newTitle : doc ? mr.title1(doc.number ?? md.draftNumber) : mr.title
	);
	const notFound = $derived(
		docQ.isError && docQ.error instanceof ApiError && docQ.error.status === 404
	);
	const ready = $derived(
		!!supplierId &&
			!!warehouseId &&
			lines.length > 0 &&
			(settlement !== 'cash_refund' || !!refundAccountId)
	);
	const amounts = $derived(lines.map(returnLineAmount));
	const total = $derived(amounts.reduce<number>((sum, a) => sum + (a ?? 0), 0));
	const totalKnown = $derived(amounts.every((a) => a !== null));
	let picker = $state<ReturnType<typeof VariantPicker>>();
	const VIEW_GRID = 'md:grid md:grid-cols-[minmax(0,1fr)_6rem_6rem_10rem_8rem] md:gap-2';
	const label = 'text-xs font-medium text-muted-foreground md:sr-only';
</script>

<PageHeader {title} back={{ href: '/purchase-returns', label: md.back }} />

{#if id && docQ.isPending}
	<Skeleton class="h-64 w-full" />
{:else if id && docQ.isError}
	<p class="text-destructive">{notFound ? mr.notFound : errorMessage(docQ.error)}</p>
{:else if editable}
	<div class="space-y-4">
		<section class="rounded-xl border bg-card p-4 shadow-xs" aria-label={mp.supplier}>
			{#if doc}
				<div class="mb-3">
					<Badge variant={docBadge[doc.status]}>{md.status[doc.status]}</Badge>
				</div>
			{/if}
			<div class="grid gap-x-4 gap-y-3 sm:grid-cols-2 lg:grid-cols-4">
				<BranchSelect id="ret-branch" bind:value={() => from.branchId, pickBranch} />
				<WarehouseSelect id="ret-warehouse" bind:value={warehouseId} {from} label={mp.warehouse} />
				<div class="space-y-1.5">
					<Label for="ret-supplier">{mp.supplier}</Label>
					<select
						id="ret-supplier"
						bind:value={supplierId}
						onchange={() => (purchaseId = '')}
						class="{nativeSelect} w-full"
						aria-invalid={!!errors.supplier_id}
					>
						<option value="" disabled>{mp.pickSupplier}</option>
						{#each suppliersQ.data?.list ?? [] as s (s.id)}
							<option value={s.id}>{s.name}</option>
						{/each}
					</select>
					{#if errors.supplier_id}
						<p class="text-xs text-destructive">{errors.supplier_id}</p>
					{/if}
				</div>
				<div class="space-y-1.5">
					<Label for="ret-purchase">{mr.purchase}</Label>
					<select
						id="ret-purchase"
						bind:value={purchaseId}
						disabled={!supplierId}
						class="{nativeSelect} w-full"
						aria-invalid={!!errors.purchase_id}
						aria-describedby={purchaseId || errors.purchase_id ? 'ret-purchase-hint' : undefined}
					>
						<option value="">{mr.noPurchase}</option>
						{#each purchasesQ.data?.list ?? [] as p (p.id)}
							<option value={p.id}>
								{p.number} · {formatDate(p.business_date, locale.current)}{p.supplier_invoice_no
									? ` · ${p.supplier_invoice_no}`
									: ''}
							</option>
						{/each}
					</select>
					{#if purchaseId || errors.purchase_id}
						<p
							id="ret-purchase-hint"
							class={cn(
								'text-xs',
								errors.purchase_id ? 'text-destructive' : 'text-muted-foreground'
							)}
						>
							{errors.purchase_id ?? mr.purchaseHint}
						</p>
					{/if}
				</div>
				<div class="space-y-1.5">
					<Label for="ret-date">{mp.date}</Label>
					<Input id="ret-date" type="date" bind:value={date} max={todayJakarta()} />
				</div>
				<div class="space-y-1.5">
					<Label for="ret-settlement">{mr.settlement}</Label>
					<select
						id="ret-settlement"
						bind:value={settlement}
						class="{nativeSelect} w-full"
						aria-describedby="ret-settlement-hint"
					>
						{#each SETTLEMENTS as s (s)}<option value={s}>{mr.settlements[s]}</option>{/each}
					</select>
					<p id="ret-settlement-hint" class="text-xs text-muted-foreground">
						{mr.settlementHints[settlement]}
					</p>
				</div>
				<div class="space-y-1.5">
					<Label for="ret-account">{mr.refundAccount}</Label>
					{#if settlement === 'cash_refund'}
						<select
							id="ret-account"
							bind:value={refundAccountId}
							class="{nativeSelect} w-full"
							aria-invalid={!!errors.refund_cash_account_id}
						>
							{#each accounts as a (a.id)}
								<option value={a.id}>{a.name}</option>
							{/each}
						</select>
						{#if errors.refund_cash_account_id}
							<p class="text-xs text-destructive">{errors.refund_cash_account_id}</p>
						{/if}
					{:else}
						<Input id="ret-account" value="" placeholder="-" disabled />
					{/if}
				</div>
				<div class="space-y-1.5">
					<Label for="ret-notes">{mp.notes}</Label>
					<Input
						id="ret-notes"
						bind:value={notes}
						maxlength={500}
						placeholder={mp.notesPlaceholder}
					/>
				</div>
			</div>
		</section>

		<section class="space-y-4 rounded-xl border bg-card p-4 shadow-xs" aria-label={md.lines}>
			{#if purchase?.lines.length}
				<div class="rounded-lg bg-muted/40 p-3">
					<p class="text-sm font-medium">{mr.fromPurchase(purchase.number ?? '')}</p>
					<div class="mt-2 flex flex-wrap gap-2">
						{#each purchase.lines as l (l.id)}
							<Button
								variant="outline"
								size="sm"
								onclick={() => addFromPurchase(l)}
								disabled={busy}
							>
								<PlusIcon aria-hidden="true" />
								{stockName(l.item.product_name, l.item.variant_label)}
								<span class="text-muted-foreground">
									{formatQty(l.qty, locale.current)}
									{l.item.unit_code}
								</span>
							</Button>
						{/each}
					</div>
				</div>
			{/if}
			<VariantPicker bind:this={picker} {warehouseId} onpick={add} disabled={busy} />
			{#if lines.length === 0}
				<p class="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
					{md.noLines}
				</p>
			{:else}
				<div class="rounded-lg border">
					<div
						class={cn(
							'hidden border-b px-3 py-2 text-sm font-medium text-muted-foreground',
							RETURN_GRID
						)}
						aria-hidden="true"
					>
						<span>{mp.item}</span>
						<span class="text-right">{mp.qty}</span>
						<span>{mp.unit}</span>
						<span class="text-right">{mr.value}</span>
						<span class="text-right">{mp.amount}</span>
						<span></span>
					</div>
					<ul>
						{#each lines as line, i (line.key)}
							{@render row(line, i)}
						{/each}
					</ul>
				</div>
			{/if}
			{#if errors.lines}<p class="text-sm text-destructive">{errors.lines}</p>{/if}
		</section>

		<DocSummary
			saved={!!id}
			{busy}
			{ready}
			onsave={saveDraft}
			onpost={() => (postOpen = true)}
			oncancel={() => (cancelOpen = true)}
			ondelete={() => (deleteOpen = true)}
		>
			<dl class="space-y-1.5 text-sm">
				<div class="flex justify-between gap-2">
					<dt class="text-muted-foreground">{md.itemCount}</dt>
					<dd class="tabular-nums">{md.itemsN(lines.length)}</dd>
				</div>
				<div class="flex justify-between gap-2 border-t pt-2 text-base font-semibold">
					<dt>{mr.total}</dt>
					<dd class="tabular-nums">{totalKnown ? formatRupiah(String(total)) : '-'}</dd>
				</div>
			</dl>
			{#if !totalKnown}<p class="text-xs text-muted-foreground">{mr.totalLater}</p>{/if}
		</DocSummary>
	</div>
{:else if doc}
	{@render detail(doc)}
{/if}

{#snippet removeButton(line: ReturnLineDraft, i: number, className: string)}
	<Button
		variant="ghost"
		size="icon-sm"
		class={cn('text-muted-foreground', className)}
		aria-label={mp.removeLine(line.label)}
		onclick={() => lines.splice(i, 1)}
	>
		<XIcon aria-hidden="true" />
	</Button>
{/snippet}

{#snippet row(line: ReturnLineDraft, i: number)}
	<li class="border-b px-3 py-2.5 last:border-b-0">
		<div class={cn('grid grid-cols-2 gap-2', RETURN_GRID)}>
			<div class="col-span-2 flex min-w-0 items-start justify-between gap-2 md:col-span-1">
				<div class="min-w-0">
					<p class="truncate font-medium" title={line.label}>{line.label}</p>
					<p class="truncate font-mono text-xs text-muted-foreground">{line.sku}</p>
				</div>
				{@render removeButton(line, i, 'md:hidden')}
			</div>
			<div class="space-y-1 md:space-y-0">
				<label for="rl-{line.key}-qty" class={label}>{mp.qty}</label>
				<Input
					id="rl-{line.key}-qty"
					inputmode="decimal"
					bind:value={lines[i].qty}
					class="text-right font-mono"
					aria-invalid={!!errors[`lines[${i}].qty`]}
					onkeydown={(e) => {
						if (e.key !== 'Enter') return;
						e.preventDefault();
						picker?.focus();
					}}
				/>
			</div>
			<div class="space-y-1 md:space-y-0">
				<label for="rl-{line.key}-unit" class={label}>{mp.unit}</label>
				<select
					id="rl-{line.key}-unit"
					bind:value={lines[i].unitId}
					class="{nativeSelect} w-full"
					disabled={line.units.length < 2}
				>
					{#each line.units as u (u.id)}<option value={u.id}>{u.code}</option>{/each}
				</select>
			</div>
			<div class="col-span-2 space-y-1 md:col-span-1 md:space-y-0">
				<label for="rl-{line.key}-value" class={label}>{mr.value}</label>
				<Input
					id="rl-{line.key}-value"
					inputmode="decimal"
					bind:value={lines[i].value}
					placeholder={mp.price}
					title={mr.valueHint}
					class="text-right font-mono placeholder:font-sans"
					aria-invalid={!!errors[`lines[${i}].unit_value`]}
				/>
			</div>
			<div
				class="col-span-2 flex items-baseline justify-between gap-2 md:col-span-1 md:block md:pt-2 md:text-right"
			>
				<span class="text-xs text-muted-foreground md:hidden">{mp.amount}</span>
				{#if amounts[i] === null}
					<span class="text-muted-foreground">-</span>
				{:else}
					<span class="font-medium tabular-nums">{formatRupiah(String(amounts[i]))}</span>
				{/if}
			</div>
			<div class="hidden md:block md:pt-0.5">{@render removeButton(line, i, '')}</div>
		</div>
		{#if line.lotTracked}
			<div class="mt-2 space-y-1 md:max-w-md">
				<label for="rl-{line.key}-batch" class="text-xs font-medium text-muted-foreground">
					{mr.batch}
				</label>
				<ReturnBatchSelect
					id="rl-{line.key}-batch"
					variantId={line.variantId}
					{warehouseId}
					bind:value={lines[i].batchId}
				/>
			</div>
		{/if}
		{#each Object.entries(errors).filter(([k]) => k.startsWith(`lines[${i}]`)) as [k, v] (k)}
			<p class="mt-1.5 text-xs text-destructive">{v}</p>
		{/each}
	</li>
{/snippet}

{#snippet detail(d: PurchaseReturn)}
	<div class="space-y-4">
		<section class="rounded-xl border bg-card p-4 shadow-xs" aria-label={mp.supplier}>
			<div class="mb-3"><Badge variant={docBadge[d.status]}>{md.status[d.status]}</Badge></div>
			<dl class="grid gap-x-4 gap-y-3 sm:grid-cols-2 lg:grid-cols-4">
				<ViewField label={m.branches.branch} value={branchOf(d.warehouse_id)} />
				<ViewField label={mp.warehouse} value={d.warehouse} />
				<ViewField label={mp.supplier} value={d.supplier} />
				<ViewField
					label={mr.purchase}
					value={d.purchase_number || (d.purchase_id ? '…' : mr.noPurchase)}
					href={d.purchase_id ? `/purchases/${d.purchase_id}` : undefined}
				/>
				<ViewField label={mp.date} value={formatDate(d.business_date, locale.current)} />
				<ViewField label={mr.settlement} value={mr.settlements[d.settlement]} />
				<ViewField label={mr.refundAccount} value={d.refund_cash_account} />
				<ViewField label={mp.notes} value={d.notes} />
			</dl>
			<p class="mt-3 text-xs text-muted-foreground">
				{md.createdBy}: {d.created_name}{d.posted_at
					? ` · ${md.postedBy(d.posted_name, formatDateTime(d.posted_at, locale.current))}`
					: ''}
			</p>
		</section>

		<section class="rounded-xl border bg-card p-4 shadow-xs" aria-label={md.lines}>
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
					<span>{mp.unit}</span>
					<span class="text-right">{mr.value}</span>
					<span class="text-right">{mp.amount}</span>
				</div>
				<ul>
					{#each d.lines as l (l.id)}
						<li class={cn('grid gap-1 border-b px-3 py-2.5 text-sm last:border-b-0', VIEW_GRID)}>
							<div class="min-w-0">
								<a href="/products/{l.item.product_id}" class="font-medium hover:underline">
									{stockName(l.item.product_name, l.item.variant_label)}
								</a>
								<p class="font-mono text-xs text-muted-foreground">
									{l.item.sku}{l.item.batch_code ? ` · ${l.item.batch_code}` : ''}
								</p>
							</div>
							<ViewCell label={mp.qty}>{formatQty(l.qty, locale.current)}</ViewCell>
							<ViewCell label={mp.unit} left>{l.item.unit_code}</ViewCell>
							<ViewCell label={mr.value}>{formatCost(l.unit_value, locale.current)}</ViewCell>
							<ViewCell label={mp.amount} class="font-medium">
								{formatRupiah(l.line_amount)}
							</ViewCell>
						</li>
					{/each}
				</ul>
			</div>
		</section>

		{#snippet paymentLink()}
			<Button variant="outline" href="/supplier-payments?focus={d.supplier_payment_id}">
				{mp.payments}
			</Button>
		{/snippet}
		<DocSummary actions={d.supplier_payment_id ? paymentLink : undefined}>
			<dl class="space-y-1.5 text-sm">
				<div class="flex justify-between gap-2">
					<dt class="text-muted-foreground">{md.itemCount}</dt>
					<dd class="tabular-nums">{md.itemsN(d.lines.length)}</dd>
				</div>
				<div class="flex justify-between gap-2 border-t pt-2 text-base font-semibold">
					<dt>{mr.total}</dt>
					<dd class="tabular-nums">{formatRupiah(d.total_amount)}</dd>
				</div>
			</dl>
		</DocSummary>
	</div>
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

{@render confirm(postOpen, (v) => (postOpen = v), md.postTitle, mr.postBody, md.post, post, false)}
{@render confirm(
	cancelOpen,
	(v) => (cancelOpen = v),
	md.cancelTitle,
	md.cancelBody,
	md.cancelDoc,
	() => run('cancel'),
	true
)}
{@render confirm(
	deleteOpen,
	(v) => (deleteOpen = v),
	md.deleteTitle,
	md.deleteBody,
	md.deleteDoc,
	() => run('remove'),
	true
)}
