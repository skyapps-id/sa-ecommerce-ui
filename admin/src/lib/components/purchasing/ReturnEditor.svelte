<script lang="ts">
	import { goto } from '$app/navigation';
	import { createQuery, useQueryClient } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import ArrowLeftIcon from '@lucide/svelte/icons/arrow-left';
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
	import * as AlertDialog from '#lib/components/ui/alert-dialog/index.js';
	import * as Table from '#lib/components/ui/table/index.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import { Textarea } from '#lib/components/ui/textarea/index.js';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import VariantPicker from '#lib/components/stock/VariantPicker.svelte';
	import ReturnBatchSelect from './ReturnBatchSelect.svelte';
	import { api, ApiError, errorMessage, fieldErrors } from '#lib/api.js';
	import { formatDateTime, formatRupiah } from '#lib/format.js';
	import { newReturnLine, returnLineFrom, type ReturnLineDraft } from '#lib/purchasing.js';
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
	import { cn } from '#lib/utils.js';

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

	const warehousesQ = createQuery(() => ({
		queryKey: ['inventory', 'warehouses'],
		queryFn: () => api.admin.inventory.warehouses()
	}));
	const warehouses = $derived((warehousesQ.data ?? []).filter((w) => w.is_active));
	const suppliersQ = createQuery(() => ({
		queryKey: ['purchasing', 'suppliers', 'active'],
		queryFn: () => api.admin.purchasing.suppliers.list({ active: true, limit: 100 })
	}));
	const accountsQ = createQuery(() => ({
		queryKey: ['cash', 'accounts'],
		queryFn: () => api.admin.cash.list()
	}));
	const accounts = $derived((accountsQ.data ?? []).filter((a) => a.is_active));

	const docQ = createQuery(() => ({
		queryKey: ['purchasing', 'return', id],
		queryFn: () => api.admin.purchasing.returns.get(id),
		enabled: !!id
	}));
	const doc = $derived(docQ.data);
	const editable = $derived(!id || doc?.status === 'draft');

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

	const purchasesQ = createQuery(() => ({
		queryKey: ['purchasing', 'purchases', { supplierId, status: 'posted' }],
		queryFn: () =>
			api.admin.purchasing.purchases.list({ supplier_id: supplierId, status: 'posted', limit: 50 }),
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

	$effect(() => {
		if (!id && !warehouseId && warehouses.length) {
			warehouseId = (warehouses.find((w) => w.is_online) ?? warehouses[0]).id;
		}
	});
	$effect(() => {
		if (!refundAccountId && accounts.length) {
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
	}

	async function addFromPurchase(l: PurchaseLine) {
		const p = await productOf(l.item.product_id);
		const units = unitsOf(p, l.variant_id, l.item.unit_code);
		lines.push({
			key: `r-${l.id}-${lines.length}`,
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
	const label = 'text-xs font-medium text-muted-foreground';
</script>

<PageHeader {title}>
	{#snippet actions()}
		<Button variant="ghost" href="/purchase-returns">
			<ArrowLeftIcon aria-hidden="true" />{md.back}
		</Button>
	{/snippet}
</PageHeader>

{#if id && docQ.isPending}
	<Skeleton class="h-64 w-full" />
{:else if id && docQ.isError}
	<p class="text-destructive">{notFound ? mr.notFound : errorMessage(docQ.error)}</p>
{:else if editable}
	<div class="grid gap-4 lg:grid-cols-[1fr_22rem]">
		<section class="space-y-3" aria-label={md.lines}>
			{#if purchase?.lines.length}
				<div class="rounded-lg border bg-muted/40 p-3">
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
			<VariantPicker {warehouseId} onpick={add} disabled={busy} />
			{#if lines.length === 0}
				<p class="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
					{md.noLines}
				</p>
			{:else}
				<ul class="space-y-3">
					{#each lines as line, i (line.key)}
						<li class="rounded-lg border bg-card p-3">
							<div class="flex items-start justify-between gap-3">
								<div class="min-w-0">
									<p class="font-medium">{line.label}</p>
									<p class="font-mono text-xs text-muted-foreground">{line.sku}</p>
								</div>
								<Button
									variant="ghost"
									size="icon-sm"
									class="text-muted-foreground"
									aria-label={mp.removeLine(line.label)}
									onclick={() => lines.splice(i, 1)}
								>
									<XIcon aria-hidden="true" />
								</Button>
							</div>
							<div class="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
								<div class="space-y-1">
									<label for="rl-{line.key}-qty" class={label}>{mp.qty}</label>
									<Input
										id="rl-{line.key}-qty"
										inputmode="decimal"
										bind:value={lines[i].qty}
										class="font-mono"
										aria-invalid={!!errors[`lines[${i}].qty`]}
									/>
								</div>
								<div class="space-y-1">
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
								<div class="col-span-2 space-y-1">
									<label for="rl-{line.key}-value" class={label}>{mr.value}</label>
									<Input
										id="rl-{line.key}-value"
										inputmode="decimal"
										bind:value={lines[i].value}
										placeholder={mr.valueHint}
										class="font-mono"
										aria-invalid={!!errors[`lines[${i}].unit_value`]}
									/>
								</div>
								{#if line.lotTracked}
									<div class="col-span-2 space-y-1">
										<label for="rl-{line.key}-batch" class={label}>{mr.batch}</label>
										<ReturnBatchSelect
											id="rl-{line.key}-batch"
											variantId={line.variantId}
											{warehouseId}
											bind:value={lines[i].batchId}
										/>
									</div>
								{/if}
							</div>
							{#each Object.entries(errors).filter( ([k]) => k.startsWith(`lines[${i}]`) ) as [k, v] (k)}
								<p class="mt-2 text-xs text-destructive">{v}</p>
							{/each}
						</li>
					{/each}
				</ul>
			{/if}
		</section>

		<aside
			class="space-y-4 rounded-xl border bg-card p-4 shadow-xs lg:sticky lg:top-4 lg:self-start"
		>
			{#if doc}<Badge variant={docBadge[doc.status]}>{md.status[doc.status]}</Badge>{/if}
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
					{#each suppliersQ.data?.list ?? [] as s (s.id)}<option value={s.id}>
							{s.name}
						</option>{/each}
				</select>
			</div>
			<div class="space-y-1.5">
				<Label for="ret-purchase">{mr.purchase}</Label>
				<select
					id="ret-purchase"
					bind:value={purchaseId}
					disabled={!supplierId}
					class="{nativeSelect} w-full"
					aria-invalid={!!errors.purchase_id}
					aria-describedby="ret-purchase-hint"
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
				<p id="ret-purchase-hint" class="text-xs text-muted-foreground">
					{errors.purchase_id ?? mr.purchaseHint}
				</p>
			</div>
			<div class="grid grid-cols-2 gap-3">
				<div class="space-y-1.5">
					<Label for="ret-warehouse">{mp.warehouse}</Label>
					<select id="ret-warehouse" bind:value={warehouseId} class="{nativeSelect} w-full">
						{#each warehouses as w (w.id)}<option value={w.id}>{w.name}</option>{/each}
					</select>
				</div>
				<div class="space-y-1.5">
					<Label for="ret-date">{mp.date}</Label>
					<Input id="ret-date" type="date" bind:value={date} max={todayJakarta()} />
				</div>
			</div>
			<fieldset class="space-y-2">
				<legend class="text-sm font-medium">{mr.settlement}</legend>
				{#each SETTLEMENTS as s (s)}
					<label
						class={cn(
							'flex cursor-pointer gap-3 rounded-lg border p-3 text-sm has-focus-visible:ring-2 has-focus-visible:ring-ring',
							settlement === s && 'border-primary bg-primary/5'
						)}
					>
						<input type="radio" bind:group={settlement} value={s} class="mt-0.5 accent-primary" />
						<span>
							<span class="font-medium">{mr.settlements[s]}</span>
							<span class="block text-xs text-muted-foreground">{mr.settlementHints[s]}</span>
						</span>
					</label>
				{/each}
			</fieldset>
			{#if settlement === 'cash_refund'}
				<div class="space-y-1.5">
					<Label for="ret-account">{mr.refundAccount}</Label>
					<select
						id="ret-account"
						bind:value={refundAccountId}
						class="{nativeSelect} w-full"
						aria-invalid={!!errors.refund_cash_account_id}
					>
						{#each accounts as a (a.id)}<option value={a.id}>{a.name}</option>{/each}
					</select>
				</div>
			{/if}
			<div class="space-y-1.5">
				<Label for="ret-notes">{mp.notes}</Label>
				<Textarea
					id="ret-notes"
					bind:value={notes}
					rows={2}
					maxlength={500}
					placeholder={mp.notesPlaceholder}
				/>
			</div>
			{#if errors.lines}<p class="text-sm text-destructive">{errors.lines}</p>{/if}
			<div class="flex flex-col gap-2">
				<Button onclick={() => (postOpen = true)} disabled={busy || !ready}>{md.post}</Button>
				<Button variant="outline" onclick={saveDraft} disabled={busy || !ready}>
					{md.saveDraft}
				</Button>
				{#if id}
					<div class="flex gap-2">
						<Button
							variant="ghost"
							class="flex-1"
							disabled={busy}
							onclick={() => (cancelOpen = true)}
						>
							{md.cancelDoc}
						</Button>
						<Button
							variant="ghost"
							class="flex-1 text-destructive hover:text-destructive"
							disabled={busy}
							onclick={() => (deleteOpen = true)}
						>
							{md.deleteDoc}
						</Button>
					</div>
				{/if}
			</div>
		</aside>
	</div>
{:else if doc}
	{@render detail(doc)}
{/if}

{#snippet detail(d: PurchaseReturn)}
	<div class="space-y-4">
		<div
			class="flex flex-wrap items-center gap-x-6 gap-y-2 rounded-xl border bg-card p-4 text-sm shadow-xs"
		>
			<Badge variant={docBadge[d.status]}>{md.status[d.status]}</Badge>
			<span><span class="text-muted-foreground">{mp.supplier}:</span> {d.supplier}</span>
			{#if d.purchase_id}
				<span>
					<span class="text-muted-foreground">{mr.purchase}:</span>
					<a href="/purchases/{d.purchase_id}" class="font-mono hover:underline">
						{d.purchase_number}
					</a>
				</span>
			{/if}
			<span>
				<span class="text-muted-foreground">{mp.date}:</span>
				{formatDate(d.business_date, locale.current)}
			</span>
			<span><span class="text-muted-foreground">{mp.warehouse}:</span> {d.warehouse}</span>
			<span>
				<span class="text-muted-foreground">{mr.settlement}:</span>
				{mr.settlements[d.settlement]}{d.refund_cash_account ? ` · ${d.refund_cash_account}` : ''}
				{#if d.supplier_payment_id}
					· <a href="/supplier-payments?focus={d.supplier_payment_id}" class="hover:underline">
						{mp.payments}
					</a>
				{/if}
			</span>
			{#if d.posted_at}
				<span class="text-muted-foreground">
					{md.postedBy(d.posted_name, formatDateTime(d.posted_at, locale.current))}
				</span>
			{/if}
			{#if d.notes}<p class="w-full text-muted-foreground">{d.notes}</p>{/if}
		</div>
		<div class="overflow-hidden rounded-xl border bg-card shadow-xs">
			<Table.Root>
				<Table.Header>
					<Table.Row>
						<Table.Head>{md.product}</Table.Head>
						<Table.Head class="text-right">{mp.qty}</Table.Head>
						<Table.Head class="hidden text-right sm:table-cell">{mr.value}</Table.Head>
						<Table.Head class="text-right">{mp.amount}</Table.Head>
					</Table.Row>
				</Table.Header>
				<Table.Body>
					{#each d.lines as l (l.id)}
						<Table.Row>
							<Table.Cell class="whitespace-normal">
								<a href="/products/{l.item.product_id}" class="font-medium hover:underline">
									{stockName(l.item.product_name, l.item.variant_label)}
								</a>
								<p class="font-mono text-xs text-muted-foreground">
									{l.item.sku}{l.item.batch_code ? ` · ${l.item.batch_code}` : ''}
								</p>
							</Table.Cell>
							<Table.Cell class="text-right whitespace-nowrap tabular-nums">
								{formatQty(l.qty, locale.current)}
								<span class="text-xs text-muted-foreground">{l.item.unit_code}</span>
							</Table.Cell>
							<Table.Cell class="hidden text-right whitespace-nowrap tabular-nums sm:table-cell">
								{formatCost(l.unit_value, locale.current)}
							</Table.Cell>
							<Table.Cell class="text-right whitespace-nowrap tabular-nums">
								{formatRupiah(l.line_amount)}
							</Table.Cell>
						</Table.Row>
					{/each}
					<Table.Row>
						<Table.Cell colspan={2} class="font-semibold sm:hidden">{mr.total}</Table.Cell>
						<Table.Cell colspan={3} class="hidden font-semibold sm:table-cell">
							{mr.total}
						</Table.Cell>
						<Table.Cell class="text-right font-semibold tabular-nums">
							{formatRupiah(d.total_amount)}
						</Table.Cell>
					</Table.Row>
				</Table.Body>
			</Table.Root>
		</div>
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
