<script lang="ts">
	import { tick } from 'svelte';
	import { goto } from '$app/navigation';
	import { createQuery, useQueryClient } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import type { Product, StockAdjustment, StockRow, StockTransfer } from '@sa-ecommerce/api';
	import * as AlertDialog from '@sa-ecommerce/ui/components/ui/alert-dialog/index.js';
	import { Badge } from '@sa-ecommerce/ui/components/ui/badge/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { Label } from '@sa-ecommerce/ui/components/ui/label/index.js';
	import { Skeleton } from '@sa-ecommerce/ui/components/ui/skeleton/index.js';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import VariantPicker from './VariantPicker.svelte';
	import DocLineRow from './DocLineRow.svelte';
	import DocSummary from './DocSummary.svelte';
	import ViewCell from './ViewCell.svelte';
	import ViewField from './ViewField.svelte';
	import { api, ApiError, errorMessage, fieldErrors } from '@sa-ecommerce/ui/api.js';
	import { formatDateTime } from '@sa-ecommerce/ui/format.js';
	import {
		docBadge,
		formatCost,
		formatDate,
		formatQty,
		formatSigned,
		nativeSelect,
		todayJakarta
	} from '#lib/stock.js';
	import {
		bumpLine,
		DOC_GRID,
		lineFrom,
		newLine,
		toLineInput,
		unitsOf,
		type DocLine
	} from '#lib/stockdocs.js';
	import { useBranches, useWarehouseNames } from '#lib/branches.svelte.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';
	import { may } from '#lib/session.svelte.js';

	type Doc = StockAdjustment | StockTransfer;

	interface Props {
		kind: 'adjustment' | 'transfer';
		/** Empty for a new document. */
		id?: string;
	}

	let { kind, id = '' }: Props = $props();

	const queryClient = useQueryClient();
	const m = $derived(t());
	const md = $derived(m.stockDocs);
	const mk = $derived(kind === 'adjustment' ? m.adjustments : m.transfers);
	const base = $derived(kind === 'adjustment' ? '/stock-adjustments' : '/stock-transfers');
	const docs = $derived(
		kind === 'adjustment' ? api.admin.stockDocs.adjustments : api.admin.stockDocs.transfers
	);

	const warehousesQ = createQuery(() => ({
		queryKey: ['inventory', 'warehouses'],
		queryFn: () => api.admin.inventory.warehouses()
	}));
	// Stock may go to another branch than the chosen one.
	const branches = useBranches();
	const warehouseName = useWarehouseNames();
	const everyQ = createQuery(() => ({
		queryKey: ['inventory', 'warehouses', 'all'],
		queryFn: () => api.admin.inventory.warehouses({ all: true }),
		enabled: kind === 'transfer'
	}));
	const targets = $derived((everyQ.data ?? []).filter((w) => w.is_active));
	const warehouses = $derived((warehousesQ.data ?? []).filter((w) => w.is_active));

	const docQ = createQuery(() => ({
		queryKey: ['inventory', kind, 'one', id],
		queryFn: () => docs.get(id) as Promise<Doc>,
		enabled: !!id
	}));
	const doc = $derived(docQ.data);
	const editable = $derived(
		(!id || doc?.status === 'draft') &&
			may(kind === 'adjustment' ? 'stock.adjust' : 'stock.transfer')
	);

	// The form. Filled once from the saved document.
	let warehouseId = $state('');
	let destId = $state('');
	let date = $state(todayJakarta());
	let notes = $state('');
	let lines = $state<DocLine[]>([]);
	let errors = $state<Record<string, string>>({});
	let filledFrom = '';
	let busy = $state(false);

	// Products are fetched once each, for their units.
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
		const d = doc;
		if (!d || filledFrom === `${d.id}:${d.status}`) return;
		filledFrom = `${d.id}:${d.status}`;
		date = d.business_date;
		notes = d.notes;
		if ('warehouse_id' in d) warehouseId = d.warehouse_id;
		else {
			warehouseId = d.source_warehouse_id;
			destId = d.dest_warehouse_id;
		}
		void Promise.all(
			d.lines.map(async (l) => {
				const p = await productOf(l.item.product_id);
				return lineFrom(l, unitsOf(p, l.variant_id, l.item.unit_code));
			})
		).then((ls) => (lines = ls));
	});

	async function add(row: StockRow, scanned = false) {
		const p = await productOf(row.product_id);
		if (scanned && bumpLine(lines, row.variant_id)) return;
		const line = newLine(row, unitsOf(p, row.variant_id, row.unit_code));
		if (scanned) line.qty = '1';
		lines.push(line);
		// Scanning goes on with the next code; an item picked by hand needs its quantity.
		if (scanned) return;
		await tick();
		document.getElementById(`line-${line.key}-qty`)?.focus();
	}

	function localErrors(e: unknown): Record<string, string> {
		const out: Record<string, string> = {};
		for (const key of Object.keys(fieldErrors(e))) {
			const field = key.replace(/^.*\./, '');
			out[key] = key.startsWith('lines[')
				? (md.lineErrors[field] ?? md.lineFallback)
				: (m.fields[field as keyof typeof m.fields] ?? m.fields.fallback);
		}
		return out;
	}

	function input() {
		const body = {
			business_date: date,
			notes: notes.trim(),
			lines: lines.map((l) => toLineInput(l, kind))
		};
		return kind === 'adjustment'
			? { ...body, warehouse_id: warehouseId }
			: { ...body, source_warehouse_id: warehouseId, dest_warehouse_id: destId };
	}

	async function save(): Promise<Doc | null> {
		if (kind === 'transfer' && warehouseId === destId) {
			toast.error(m.transfers.sameWarehouse);
			return null;
		}
		errors = {};
		try {
			const body = input();
			const saved = (
				id
					? kind === 'adjustment'
						? await api.admin.stockDocs.adjustments.update(id, body as never)
						: await api.admin.stockDocs.transfers.update(id, body as never)
					: kind === 'adjustment'
						? await api.admin.stockDocs.adjustments.create(body as never)
						: await api.admin.stockDocs.transfers.create(body as never)
			) as Doc;
			queryClient.setQueryData(['inventory', kind, 'one', saved.id], saved);
			void queryClient.invalidateQueries({ queryKey: ['inventory', `${kind}s`] });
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
		if (!id) await goto(`${base}/${saved.id}`, { replaceState: true });
	}

	let postOpen = $state(false);
	let cancelOpen = $state(false);
	let deleteOpen = $state(false);

	async function post() {
		busy = true;
		let saved: Doc | null = null;
		try {
			saved = await save();
			if (!saved) return;
			const posted = (await docs.post(saved.id)) as Doc;
			filledFrom = '';
			queryClient.setQueryData(['inventory', kind, 'one', posted.id], posted);
			void queryClient.invalidateQueries({ queryKey: ['inventory'] });
			void queryClient.invalidateQueries({ queryKey: ['products'] });
			toast.success(md.posted(posted.number ?? ''));
			if (!id) await goto(`${base}/${posted.id}`, { replaceState: true });
		} catch (e) {
			errors = localErrors(e);
			toast.error(errorMessage(e));
			// The draft was saved before posting failed: carry on from it.
			if (!id && saved) await goto(`${base}/${saved.id}`, { replaceState: true });
		} finally {
			busy = false;
			postOpen = false;
		}
	}

	async function cancelDoc() {
		busy = true;
		try {
			const d = (await docs.cancel(id)) as Doc;
			filledFrom = '';
			queryClient.setQueryData(['inventory', kind, 'one', id], d);
			void queryClient.invalidateQueries({ queryKey: ['inventory', `${kind}s`] });
			toast.success(md.cancelled);
		} catch (e) {
			toast.error(errorMessage(e));
		} finally {
			busy = false;
			cancelOpen = false;
		}
	}

	async function removeDoc() {
		busy = true;
		try {
			await docs.remove(id);
			void queryClient.invalidateQueries({ queryKey: ['inventory', `${kind}s`] });
			toast.success(md.deleted);
			await goto(base);
		} catch (e) {
			toast.error(errorMessage(e));
		} finally {
			busy = false;
			deleteOpen = false;
		}
	}

	const title = $derived(
		!id ? mk.newTitle : doc ? mk.title1(doc.number ?? md.draftNumber) : mk.title
	);
	const notFound = $derived(
		docQ.isError && docQ.error instanceof ApiError && docQ.error.status === 404
	);
	const ready = $derived(lines.length > 0 && (kind !== 'transfer' || !!destId));
	let picker = $state<ReturnType<typeof VariantPicker>>();
	const VIEW_GRID = {
		adjustment: 'md:grid md:grid-cols-[minmax(0,1fr)_11rem_6rem_6rem_9rem] md:gap-2',
		transfer: 'md:grid md:grid-cols-[minmax(0,1fr)_7rem_7rem_9rem] md:gap-2'
	};
</script>

<PageHeader {title} back={{ href: base, label: md.back }} />

{#if id && docQ.isPending}
	<Skeleton class="h-64 w-full" />
{:else if id && docQ.isError}
	<p class="text-destructive">{notFound ? md.empty : errorMessage(docQ.error)}</p>
{:else if editable}
	<div class="space-y-4">
		<section class="rounded-xl border bg-card p-4 shadow-xs" aria-label={md.warehouse}>
			{#if doc}
				<div class="mb-3">
					<Badge variant={docBadge[doc.status]}>{md.status[doc.status]}</Badge>
				</div>
			{/if}
			<div class="grid gap-x-4 gap-y-3 sm:grid-cols-2 lg:grid-cols-4">
				<div class="space-y-1.5">
					<Label for="doc-warehouse">
						{kind === 'transfer' ? m.transfers.source : md.warehouse}
					</Label>
					<select id="doc-warehouse" bind:value={warehouseId} class="{nativeSelect} w-full">
						{#each warehouses as w (w.id)}
							<option value={w.id}>
								{branches.place(w)}{w.is_online ? ` (${m.stock.online})` : ''}
							</option>
						{/each}
					</select>
				</div>
				{#if kind === 'transfer'}
					<div class="space-y-1.5">
						<Label for="doc-dest">{m.transfers.dest}</Label>
						<select id="doc-dest" bind:value={destId} class="{nativeSelect} w-full">
							<option value="" disabled>{md.pickWarehouse}</option>
							{#each targets.filter((w) => w.id !== warehouseId) as w (w.id)}
								<option value={w.id}>{branches.place(w)}</option>
							{/each}
						</select>
					</div>
				{/if}
				<div class="space-y-1.5">
					<Label for="doc-date">{md.date}</Label>
					<Input id="doc-date" type="date" bind:value={date} max={todayJakarta()} />
				</div>
				<div class={cn('space-y-1.5', kind === 'adjustment' && 'sm:col-span-2')}>
					<Label for="doc-notes">{md.notes}</Label>
					<Input
						id="doc-notes"
						bind:value={notes}
						maxlength={500}
						placeholder={md.notesPlaceholder}
					/>
				</div>
			</div>
		</section>

		<section class="space-y-4 rounded-xl border bg-card p-4 shadow-xs" aria-label={md.lines}>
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
							DOC_GRID[kind]
						)}
						aria-hidden="true"
					>
						<span>{md.product}</span>
						{#if kind === 'adjustment'}<span>{md.reason}</span>{/if}
						<span class="text-right">{md.qty}</span>
						<span>{md.unit}</span>
						{#if kind === 'adjustment'}<span class="text-right">{md.cost}</span>{/if}
						<span></span>
					</div>
					<ul>
						{#each lines as line, i (line.key)}
							<DocLineRow
								bind:line={lines[i]}
								index={i}
								{kind}
								{warehouseId}
								{errors}
								onremove={() => lines.splice(i, 1)}
								ondone={() => picker?.focus()}
							/>
						{/each}
					</ul>
				</div>
			{/if}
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
			<dl class="flex justify-between gap-2 text-sm">
				<dt class="text-muted-foreground">{md.itemCount}</dt>
				<dd class="font-medium tabular-nums">{md.itemsN(lines.length)}</dd>
			</dl>
		</DocSummary>
	</div>
{:else if doc}
	{@render readOnly(doc)}
{/if}

{#snippet readOnly(d: Doc)}
	<div class="space-y-4">
		<section class="rounded-xl border bg-card p-4 shadow-xs" aria-label={md.warehouse}>
			<div class="mb-3"><Badge variant={docBadge[d.status]}>{md.status[d.status]}</Badge></div>
			<dl class="grid gap-x-4 gap-y-3 sm:grid-cols-2 lg:grid-cols-4">
				{#if 'warehouse' in d}
					<ViewField label={md.warehouse} value={warehouseName(d.warehouse_id, d.warehouse)} />
				{:else}
					<ViewField
						label={m.transfers.source}
						value={warehouseName(d.source_warehouse_id, d.source_warehouse)}
					/>
					<ViewField
						label={m.transfers.dest}
						value={warehouseName(d.dest_warehouse_id, d.dest_warehouse)}
					/>
				{/if}
				<ViewField label={md.date} value={formatDate(d.business_date, locale.current)} />
				<ViewField
					label={md.notes}
					value={d.notes}
					wrapClass={kind === 'adjustment' ? 'sm:col-span-2' : ''}
				/>
			</dl>
			<p class="mt-3 text-xs text-muted-foreground">
				{md.createdBy}: {d.created_name}{d.posted_at
					? ` · ${md.postedBy(d.posted_name, formatDateTime(d.posted_at, locale.current))}`
					: ''} · {md.readOnly}
			</p>
		</section>

		<section class="rounded-xl border bg-card p-4 shadow-xs" aria-label={md.lines}>
			<div class="rounded-lg border">
				<div
					class={cn(
						'hidden border-b px-3 py-2 text-sm font-medium text-muted-foreground',
						VIEW_GRID[kind]
					)}
					aria-hidden="true"
				>
					<span>{md.product}</span>
					{#if kind === 'adjustment'}<span>{md.reason}</span>{/if}
					<span class="text-right">{md.qty}</span>
					<span>{md.unit}</span>
					<span class="text-right">{md.cost}</span>
				</div>
				<ul>
					{#each d.lines as l (l.id)}
						<li
							class={cn('grid gap-1 border-b px-3 py-2.5 text-sm last:border-b-0', VIEW_GRID[kind])}
						>
							<div class="min-w-0">
								<a href="/products/{l.item.product_id}" class="font-medium hover:underline">
									{l.item.product_name}{l.item.variant_label ? ` · ${l.item.variant_label}` : ''}
								</a>
								<p class="font-mono text-xs text-muted-foreground">
									{l.item.sku}{l.item.batch_code ? ` · ${l.item.batch_code}` : ''}{l.item
										.expiry_date
										? ` · exp ${formatDate(l.item.expiry_date, locale.current)}`
										: ''}
								</p>
							</div>
							{#if 'reason' in l}
								<ViewCell label={md.reason} left>{m.stock.reasons[l.reason]}</ViewCell>
							{/if}
							<ViewCell label={md.qty}>
								{kind === 'adjustment'
									? formatSigned(l.qty, locale.current)
									: formatQty(l.qty, locale.current)}
							</ViewCell>
							<ViewCell label={md.unit} left>{l.item.unit_code}</ViewCell>
							<ViewCell label={md.cost} class="md:text-muted-foreground">
								{l.unit_cost ? formatCost(l.unit_cost, locale.current) : '-'}
							</ViewCell>
						</li>
					{/each}
				</ul>
			</div>
		</section>

		<DocSummary>
			<dl class="flex justify-between gap-2 text-sm">
				<dt class="text-muted-foreground">{md.itemCount}</dt>
				<dd class="font-medium tabular-nums">{md.itemsN(d.lines.length)}</dd>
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
	run: () => void,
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
					onclick={run}
				>
					{action}
				</AlertDialog.Action>
			</AlertDialog.Footer>
		</AlertDialog.Content>
	</AlertDialog.Root>
{/snippet}

{@render confirm(postOpen, (v) => (postOpen = v), md.postTitle, md.postBody, md.post, post, false)}
{@render confirm(
	cancelOpen,
	(v) => (cancelOpen = v),
	md.cancelTitle,
	md.cancelBody,
	md.cancelDoc,
	cancelDoc,
	true
)}
{@render confirm(
	deleteOpen,
	(v) => (deleteOpen = v),
	md.deleteTitle,
	md.deleteBody,
	md.deleteDoc,
	removeDoc,
	true
)}
