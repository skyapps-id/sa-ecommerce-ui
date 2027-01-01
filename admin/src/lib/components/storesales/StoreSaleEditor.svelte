<script lang="ts">
	import { onMount, tick, untrack } from 'svelte';
	import { goto } from '$app/navigation';
	import { createQuery, useQueryClient } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import type { StoreBuyer, StoreItem, StoreSale } from '@sa-ecommerce/api';
	import * as AlertDialog from '@sa-ecommerce/ui/components/ui/alert-dialog/index.js';
	import * as Dialog from '@sa-ecommerce/ui/components/ui/dialog/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { Label } from '@sa-ecommerce/ui/components/ui/label/index.js';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import BranchSelect from '#lib/components/BranchSelect.svelte';
	import WarehouseSelect from '#lib/components/WarehouseSelect.svelte';
	import DocSummary from '#lib/components/stock/DocSummary.svelte';
	import VariantPicker, { type PickSource } from '#lib/components/stock/VariantPicker.svelte';
	import BuyerPicker from '#lib/components/receivables/BuyerPicker.svelte';
	import StoreSaleLineRow from './StoreSaleLineRow.svelte';
	import StoreSaleTotals from './StoreSaleTotals.svelte';
	import { useWarehouseChoice } from '#lib/branches.svelte.js';
	import { api, errorMessage, fieldErrors } from '@sa-ecommerce/ui/api.js';
	import { formatRupiah } from '@sa-ecommerce/ui/format.js';
	import { moneyInput } from '#lib/purchasing.js';
	import { formatQty, nativeSelect, todayJakarta } from '#lib/stock.js';
	import { addDays } from '#lib/receivables.js';
	import { bumpLine } from '#lib/stockdocs.js';
	import {
		accountsFor,
		CREDIT_DAYS,
		creditReady,
		newSaleLine,
		readyToSell,
		roughAmount,
		SALE_GRID,
		saleLineFrom,
		shortVariants,
		stocked,
		STORE_PAYMENTS,
		toPricing,
		toSaleInput,
		type SaleForm
	} from '#lib/storesales.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';

	interface Props {
		/** The draft to go on with; none for a new sale. */
		sale?: StoreSale;
	}
	let { sale }: Props = $props();

	const queryClient = useQueryClient();
	const m = $derived(t());
	const ms = $derived(m.storeSales);
	const today = todayJakarta();
	const id = $derived(sale?.id ?? '');

	// The form starts from the draft and then is the user's.
	const draft = untrack(() => sale);
	const f = $state<SaleForm>({
		warehouseId: draft?.warehouse_id ?? '',
		date: draft?.business_date ?? today,
		buyerId: draft?.buyer_id ?? '',
		buyerName: draft?.buyer_name ?? '',
		buyerPhone: draft?.buyer_phone ?? '',
		method: draft?.payment_method ?? 'cash',
		accountId: draft?.cash_account_id ?? '',
		dueDate: draft?.due_date ?? '',
		down: Number(draft?.down_amount) ? String(Number(draft?.down_amount)) : '',
		discountKind: draft?.discount_kind ?? 'amount',
		discount: Number(draft?.discount_value) ? String(Number(draft?.discount_value)) : '',
		notes: draft?.notes ?? '',
		lines: draft?.lines.map(saleLineFrom) ?? []
	});
	let errors = $state<Record<string, string>>({});
	let busy = $state(false);

	const from = useWarehouseChoice({
		get: () => f.warehouseId,
		set: (v) => (f.warehouseId = v),
		fill: () => !draft
	});
	const accountsQ = createQuery(() => ({
		queryKey: ['cash', 'accounts', { branch: '', active: true }],
		queryFn: () => api.admin.cash.list({ active: true })
	}));
	const accounts = $derived(accountsFor(f.method, accountsQ.data ?? [], from.branchId));
	// The usual account of the branch and method, until somebody picks another.
	$effect(() => {
		if (!accountsQ.data || !from.branchId) return;
		if (!accounts.some((a) => a.id === f.accountId)) f.accountId = accounts[0]?.id ?? '';
	});

	const source = $derived<PickSource<StoreItem>>({
		key: ['store-sales', 'items', f.warehouseId],
		find: (search) =>
			f.warehouseId
				? api.admin.storeSales.items(f.warehouseId, search || undefined)
				: Promise.resolve([]),
		note: (i) =>
			`${formatRupiah(i.price)} · ${formatQty(i.available, locale.current)} ${i.units[0]?.code ?? ''}`
	});

	/** Stock and units of the lines, of a draft just opened or after another warehouse. */
	async function refreshLines(warehouseId: string) {
		await Promise.all(
			f.lines.map(async (l) => {
				const found = await api.admin.storeSales.items(warehouseId, l.sku).catch(() => []);
				if (warehouseId !== f.warehouseId) return;
				stocked(
					l,
					found.find((i) => i.variant_id === l.variantId)
				);
			})
		);
	}
	let stockOf = '';
	$effect(() => {
		const w = f.warehouseId;
		if (!w || w === stockOf) return;
		stockOf = w;
		untrack(() => void refreshLines(w));
	});

	let picker = $state<{ focus: () => void }>();
	onMount(() => {
		if (!draft) picker?.focus();
	});

	async function add(item: StoreItem, scanned = false) {
		if (scanned && bumpLine(f.lines, item.variant_id)) return;
		const line = newSaleLine(item);
		f.lines.push(line);
		if (scanned) return;
		await tick();
		const qty = document.getElementById(`sl-${line.key}-qty`) as HTMLInputElement | null;
		qty?.focus();
		qty?.select();
	}

	// Live pricing: the server computes exactly what posting would.
	let preview = $state<StoreSale | null>(null);
	let pricing = $state(false);
	const canPrice = $derived(!!f.warehouseId && !!f.accountId && readyToSell(f.lines));
	$effect(() => {
		if (!canPrice) {
			preview = null;
			pricing = false;
			return;
		}
		const body = toPricing(f, accounts);
		let stale = false;
		pricing = true;
		const timer = setTimeout(async () => {
			try {
				const priced = await api.admin.storeSales.calculate(body);
				if (stale) return;
				preview = priced;
				errors = {};
			} catch (e) {
				if (stale) return;
				preview = null;
				errors = localErrors(e);
			}
			pricing = false;
		}, 400);
		return () => {
			stale = true;
			clearTimeout(timer);
		};
	});

	const estimate = $derived(String(f.lines.reduce((sum, l) => sum + roughAmount(l), 0)));
	const short = $derived(shortVariants(f.lines));
	const why = $derived(
		f.lines.length === 0
			? ms.noLines
			: !readyToSell(f.lines)
				? ms.previewHint
				: accountsQ.data && !f.accountId
					? ms.noAccount
					: pricing
						? ms.calculating
						: ''
	);

	function localErrors(e: unknown): Record<string, string> {
		const out: Record<string, string> = {};
		for (const key of Object.keys(fieldErrors(e))) {
			// Too little stock also names the lines; each line says so itself.
			if (key === 'lines' && f.lines.length) continue;
			const field = key.replace(/^.*\./, '');
			out[key] = key.startsWith('lines[')
				? (ms.lineErrors[field] ?? ms.lineFallback)
				: (ms.fieldErrors[field] ?? m.fields.fallback);
		}
		return out;
	}
	function failed(e: unknown) {
		errors = localErrors(e);
		toast.error(errorMessage(e));
	}

	/** Once saved, another try goes on with the same draft. */
	let savedId = untrack(() => sale?.id ?? '');
	async function save(cash = ''): Promise<StoreSale> {
		const body = toSaleInput(f, cash);
		const saved = savedId
			? await api.admin.storeSales.update(savedId, body)
			: await api.admin.storeSales.create(body);
		savedId = saved.id;
		return saved;
	}

	async function saveDraft() {
		busy = true;
		try {
			const saved = await save();
			queryClient.setQueryData(['store-sales', 'detail', saved.id], saved);
			void queryClient.invalidateQueries({ queryKey: ['store-sales', 'list'] });
			toast.success(ms.saved);
			if (!id) await goto(`/store-sales/${saved.id}`, { replaceState: true });
		} catch (e) {
			failed(e);
		} finally {
			busy = false;
		}
	}

	let payOpen = $state(false);
	let cancelOpen = $state(false);
	let deleteOpen = $state(false);
	let cash = $state('');
	const total = $derived(Number(preview?.total_amount ?? 0));
	const given = $derived(f.method === 'cash' ? moneyInput(cash) : '');
	const badCash = $derived(
		f.method === 'cash' && !!cash.trim() && (!given || Number(given) < total)
	);

	const credit = $derived(f.method === 'credit');
	const downNum = $derived(Number(moneyInput(f.down)) || 0);
	const badDown = $derived(
		!!f.down.trim() && (moneyInput(f.down) === '' || (downNum > 0 && downNum >= total))
	);
	const badDue = $derived(!!f.dueDate && f.dueDate < f.date);

	function payBy(method: SaleForm['method']) {
		f.method = method;
		if (method === 'credit' && !f.dueDate) f.dueDate = addDays(f.date, CREDIT_DAYS);
	}
	function pickBuyer(b: StoreBuyer | null) {
		f.buyerId = b?.id ?? '';
		if (!b) return;
		f.buyerName = b.name;
		f.buyerPhone = b.phone;
	}
	/** Another name typed is somebody else; without a known buyer it is no credit sale. */
	function typedBuyer() {
		f.buyerId = '';
		if (f.method === 'credit') f.method = 'cash';
	}
	// Half-filled terms are dropped with the dialog, so the draft can still be saved.
	$effect(() => {
		if (!payOpen && f.method === 'credit' && preview && !creditReady(f, total)) f.method = 'cash';
	});

	function pay() {
		cash = '';
		payOpen = true;
	}

	async function post() {
		busy = true;
		try {
			const saved = await save(given);
			const posted = await api.admin.storeSales.post(saved.id);
			for (const key of ['inventory', 'products', 'cash', 'reports', 'receivables']) {
				void queryClient.invalidateQueries({ queryKey: [key] });
			}
			void queryClient.invalidateQueries({ queryKey: ['store-sales', 'list'] });
			void queryClient.invalidateQueries({ queryKey: ['store-sales', 'items'] });
			payOpen = false;
			toast.success(ms.posted(posted.number ?? ''));
			queryClient.setQueryData(['store-sales', 'detail', posted.id], posted);
			if (!id) await goto(`/store-sales/${posted.id}`, { replaceState: true });
		} catch (e) {
			payOpen = false;
			failed(e);
			// Somebody else may have bought the goods meanwhile.
			void refreshLines(f.warehouseId);
			void queryClient.invalidateQueries({ queryKey: ['store-sales', 'list'] });
		} finally {
			busy = false;
		}
	}

	async function drop(remove: boolean) {
		busy = true;
		try {
			if (remove) {
				await api.admin.storeSales.remove(id);
				toast.success(ms.deleted);
				await goto('/store-sales');
			} else {
				const d = await api.admin.storeSales.cancel(id);
				toast.success(ms.cancelled);
				queryClient.setQueryData(['store-sales', 'detail', id], d);
			}
			void queryClient.invalidateQueries({ queryKey: ['store-sales', 'list'] });
		} catch (e) {
			toast.error(errorMessage(e));
		} finally {
			busy = cancelOpen = deleteOpen = false;
		}
	}
</script>

<PageHeader
	title={sale ? ms.title1(m.stockDocs.draftNumber) : ms.newTitle}
	back={{ href: '/store-sales', label: ms.back }}
/>

<div class="space-y-4">
	<section class="rounded-xl border bg-card p-4 shadow-xs" aria-label={ms.buyer}>
		<div class="grid gap-x-4 gap-y-3 sm:grid-cols-2 lg:grid-cols-4">
			<BranchSelect id="sale-branch" bind:value={from.branchId} />
			<WarehouseSelect id="sale-warehouse" bind:value={f.warehouseId} {from} label={ms.warehouse} />
			<div class="space-y-1.5">
				<Label for="sale-date">{ms.date}</Label>
				<Input
					id="sale-date"
					type="date"
					bind:value={f.date}
					max={today}
					aria-invalid={!!errors.business_date}
				/>
				{@render fieldError('business_date')}
			</div>
			<div class="space-y-1.5">
				<Label for="sale-disc">{ms.discount}</Label>
				<div class="flex">
					<Input
						id="sale-disc"
						inputmode="decimal"
						bind:value={f.discount}
						placeholder="0"
						class="rounded-r-none text-right font-mono"
						aria-invalid={!!errors.discount_value}
					/>
					<select
						bind:value={f.discountKind}
						aria-label="{ms.discount} Rp/%"
						class={cn(
							nativeSelect,
							'w-17 shrink-0 rounded-l-none border-l-0 bg-muted/40 text-muted-foreground'
						)}
					>
						<option value="amount">Rp</option>
						<option value="percent">%</option>
					</select>
				</div>
				{@render fieldError('discount_value')}
			</div>
			<div class="space-y-1.5">
				<Label for="sale-buyer">{ms.buyerName}</Label>
				<Input
					id="sale-buyer"
					bind:value={f.buyerName}
					oninput={typedBuyer}
					maxlength={100}
					placeholder={ms.optional}
					autocomplete="off"
				/>
			</div>
			<div class="space-y-1.5">
				<Label for="sale-phone">{ms.buyerPhone}</Label>
				<Input
					id="sale-phone"
					type="tel"
					bind:value={f.buyerPhone}
					oninput={typedBuyer}
					maxlength={30}
					placeholder={ms.optional}
					autocomplete="off"
				/>
			</div>
			<div class="space-y-1.5 sm:col-span-2">
				<Label for="sale-notes">{ms.notes}</Label>
				<Input id="sale-notes" bind:value={f.notes} maxlength={500} placeholder={ms.optional} />
			</div>
		</div>
	</section>

	<section class="space-y-4 rounded-xl border bg-card p-4 shadow-xs" aria-label={ms.lines}>
		<VariantPicker bind:this={picker} {source} onpick={add} disabled={busy || !f.warehouseId} />
		{#if f.lines.length === 0}
			<p class="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
				{ms.noLines}
			</p>
		{:else}
			<div class="rounded-lg border">
				<div
					class={cn(
						'hidden border-b px-3 py-2 text-sm font-medium text-muted-foreground',
						SALE_GRID
					)}
					aria-hidden="true"
				>
					<span>{ms.item}</span>
					<span class="text-right">{ms.qty}</span>
					<span>{ms.unit}</span>
					<span class="text-right">{ms.price}</span>
					<span class="text-right">{ms.lineDiscount}</span>
					<span class="text-right">{ms.amount}</span>
					<span></span>
				</div>
				<ul>
					{#each f.lines as line, i (line.key)}
						<StoreSaleLineRow
							bind:line={f.lines[i]}
							index={i}
							priced={pricing ? undefined : preview?.lines[i]}
							short={short.has(line.variantId)}
							{errors}
							onremove={() => f.lines.splice(i, 1)}
							ondone={() => picker?.focus()}
						/>
					{/each}
				</ul>
			</div>
		{/if}
		{@render fieldError('lines')}
	</section>

	<DocSummary
		saved={!!sale}
		{busy}
		ready={canPrice}
		canPost={!!preview && !pricing}
		postLabel={ms.pay}
		onsave={saveDraft}
		onpost={pay}
		oncancel={() => (cancelOpen = true)}
		ondelete={() => (deleteOpen = true)}
	>
		{#if preview && !pricing}
			<StoreSaleTotals sale={preview} />
		{:else}
			<dl class="flex justify-between gap-2 text-base font-semibold">
				<dt>
					{ms.total}
					<span class="text-xs font-normal text-muted-foreground">({ms.estimate})</span>
				</dt>
				<dd class="tabular-nums">{formatRupiah(estimate)}</dd>
			</dl>
		{/if}
		{#if why}<p class="text-xs text-muted-foreground">{why}</p>{/if}
	</DocSummary>
</div>

{#snippet fieldError(field: string)}
	{#if errors[field]}<p class="text-xs text-destructive">{errors[field]}</p>{/if}
{/snippet}

<Dialog.Root bind:open={payOpen}>
	<Dialog.Content class="sm:max-w-md">
		<Dialog.Header>
			<Dialog.Title>{ms.payTitle}</Dialog.Title>
			<Dialog.Description>{ms.payBody}</Dialog.Description>
		</Dialog.Header>
		<form
			class="space-y-4"
			onsubmit={(e) => {
				e.preventDefault();
				void post();
			}}
		>
			<div class="flex items-baseline justify-between gap-2 rounded-lg border p-3">
				<span class="text-muted-foreground">{ms.total}</span>
				<span class="text-xl font-semibold tabular-nums">{formatRupiah(String(total))}</span>
			</div>
			<div role="group" aria-label={ms.payment} class="grid grid-cols-2 gap-2 sm:grid-cols-4">
				{#each STORE_PAYMENTS as p (p)}
					<Button
						type="button"
						variant={f.method === p ? 'default' : 'outline'}
						aria-pressed={f.method === p}
						disabled={busy}
						onclick={() => payBy(p)}
					>
						{ms.methods[p]}
					</Button>
				{/each}
			</div>
			{#if credit}
				<BuyerPicker
					buyerId={f.buyerId}
					name={f.buyerName}
					phone={f.buyerPhone}
					more={total - downNum}
					onpick={pickBuyer}
				/>
				<div class="grid gap-4 sm:grid-cols-2">
					<div class="space-y-1.5">
						<Label for="sale-due">{ms.dueDate}</Label>
						<Input
							id="sale-due"
							type="date"
							bind:value={f.dueDate}
							min={f.date}
							required
							aria-invalid={badDue}
							aria-describedby="sale-due-error"
						/>
						<p id="sale-due-error" class="text-xs text-destructive">{badDue ? ms.badDue : ''}</p>
					</div>
					<div class="space-y-1.5">
						<Label for="sale-down">{ms.down}</Label>
						<Input
							id="sale-down"
							inputmode="numeric"
							bind:value={f.down}
							placeholder={ms.optional}
							class="text-right font-mono"
							autocomplete="off"
							aria-invalid={badDown}
							aria-describedby="sale-down-error"
						/>
						<p id="sale-down-error" class="text-xs text-destructive">
							{badDown ? ms.badDown : ''}
						</p>
					</div>
				</div>
			{/if}
			<div class="space-y-1.5" hidden={credit && !downNum}>
				<Label for="sale-account">{credit ? ms.downAccount : ms.account}</Label>
				<select
					id="sale-account"
					bind:value={f.accountId}
					disabled={!accounts.length}
					class={cn(nativeSelect, 'w-full')}
					aria-describedby={accounts.length ? undefined : 'sale-account-none'}
				>
					{#each accounts as a (a.id)}<option value={a.id}>{a.name}</option>{/each}
				</select>
				{#if accountsQ.data && !accounts.length}
					<p id="sale-account-none" class="text-xs text-destructive">{ms.noAccount}</p>
				{/if}
			</div>
			{#if f.method === 'cash'}
				<div class="space-y-1.5">
					<Label for="sale-cash">{ms.received}</Label>
					<div class="flex gap-2">
						<Input
							id="sale-cash"
							inputmode="numeric"
							bind:value={cash}
							placeholder={ms.optional}
							class="text-right font-mono"
							autocomplete="off"
							aria-invalid={badCash}
							aria-describedby="sale-change"
						/>
						<Button type="button" variant="outline" onclick={() => (cash = String(total))}>
							{ms.exact}
						</Button>
					</div>
					<p
						id="sale-change"
						class={cn('min-h-5 text-sm', badCash && 'text-destructive')}
						aria-live="polite"
					>
						{#if badCash}{ms.tooLittle}{:else if given}
							{ms.change}:
							<span class="font-semibold tabular-nums">
								{formatRupiah(String(Number(given) - total))}
							</span>
						{/if}
					</p>
				</div>
			{/if}
			{#if credit}
				<div class="flex items-baseline justify-between gap-2 rounded-lg border p-3">
					<span class="text-muted-foreground">{ms.owed}</span>
					<span class="text-lg font-semibold tabular-nums">
						{formatRupiah(String(Math.max(0, total - downNum)))}
					</span>
				</div>
			{/if}
			<Dialog.Footer>
				<Button type="button" variant="outline" disabled={busy} onclick={() => (payOpen = false)}>
					{m.common.cancel}
				</Button>
				<Button
					type="submit"
					disabled={busy ||
						pricing ||
						!preview ||
						badCash ||
						(credit ? !creditReady(f, total) : !f.accountId)}
				>
					{ms.post}
				</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>

{@render confirm(
	cancelOpen,
	(v) => (cancelOpen = v),
	[ms.cancelTitle, ms.cancelBody, ms.cancelDoc],
	false
)}
{@render confirm(
	deleteOpen,
	(v) => (deleteOpen = v),
	[ms.deleteTitle, ms.deleteBody, ms.deleteDoc],
	true
)}

{#snippet confirm(
	open: boolean,
	set: (v: boolean) => void,
	[title, body, action]: string[],
	remove: boolean
)}
	<AlertDialog.Root {open} onOpenChange={set}>
		<AlertDialog.Content>
			<AlertDialog.Header>
				<AlertDialog.Title>{title}</AlertDialog.Title>
				<AlertDialog.Description>{body}</AlertDialog.Description>
			</AlertDialog.Header>
			<AlertDialog.Footer>
				<AlertDialog.Cancel disabled={busy}>{m.common.back}</AlertDialog.Cancel>
				<AlertDialog.Action
					disabled={busy}
					class="bg-destructive text-white hover:bg-destructive/90"
					onclick={() => drop(remove)}
				>
					{action}
				</AlertDialog.Action>
			</AlertDialog.Footer>
		</AlertDialog.Content>
	</AlertDialog.Root>
{/snippet}
