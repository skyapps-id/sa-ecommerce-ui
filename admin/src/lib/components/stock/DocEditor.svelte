<script lang="ts">
	import { goto } from '$app/navigation';
	import { createQuery, useQueryClient } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import ArrowLeftIcon from '@lucide/svelte/icons/arrow-left';
	import type { Product, StockAdjustment, StockRow, StockTransfer } from '@sa-ecommerce/api';
	import * as AlertDialog from '#lib/components/ui/alert-dialog/index.js';
	import * as Table from '#lib/components/ui/table/index.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import { Textarea } from '#lib/components/ui/textarea/index.js';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import VariantPicker from './VariantPicker.svelte';
	import DocLineRow from './DocLineRow.svelte';
	import { api, ApiError, errorMessage, fieldErrors } from '#lib/api.js';
	import { formatDateTime } from '#lib/format.js';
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
		lineFrom,
		newLine,
		toLineInput,
		unitsOf,
		type DocLine
	} from '#lib/stockdocs.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';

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
	const warehouses = $derived((warehousesQ.data ?? []).filter((w) => w.is_active));

	const docQ = createQuery(() => ({
		queryKey: ['inventory', kind, 'one', id],
		queryFn: () => docs.get(id) as Promise<Doc>,
		enabled: !!id
	}));
	const doc = $derived(docQ.data);
	const editable = $derived(!id || doc?.status === 'draft');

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
</script>

<PageHeader {title}>
	{#snippet actions()}
		<Button variant="ghost" href={base}><ArrowLeftIcon aria-hidden="true" />{md.back}</Button>
	{/snippet}
</PageHeader>

{#if id && docQ.isPending}
	<Skeleton class="h-64 w-full" />
{:else if id && docQ.isError}
	<p class="text-destructive">{notFound ? md.empty : errorMessage(docQ.error)}</p>
{:else if editable}
	<div class="grid gap-4 lg:grid-cols-[1fr_20rem]">
		<section class="space-y-3" aria-label={md.lines}>
			<VariantPicker {warehouseId} onpick={add} disabled={busy} />
			{#if lines.length === 0}
				<p class="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
					{md.noLines}
				</p>
			{:else}
				<ul class="space-y-3">
					{#each lines as line, i (line.key)}
						<DocLineRow
							bind:line={lines[i]}
							index={i}
							{kind}
							{warehouseId}
							{errors}
							onremove={() => lines.splice(i, 1)}
						/>
					{/each}
				</ul>
			{/if}
		</section>

		<aside
			class="space-y-4 rounded-xl border bg-card p-4 shadow-xs lg:sticky lg:top-4 lg:self-start"
		>
			{#if doc}
				<Badge variant={docBadge[doc.status]}>{md.status[doc.status]}</Badge>
			{/if}
			<div class="space-y-1.5">
				<Label for="doc-warehouse">{kind === 'transfer' ? m.transfers.source : md.warehouse}</Label>
				<select id="doc-warehouse" bind:value={warehouseId} class="{nativeSelect} w-full">
					{#each warehouses as w (w.id)}
						<option value={w.id}>{w.name}{w.is_online ? ` (${m.stock.online})` : ''}</option>
					{/each}
				</select>
			</div>
			{#if kind === 'transfer'}
				<div class="space-y-1.5">
					<Label for="doc-dest">{m.transfers.dest}</Label>
					<select id="doc-dest" bind:value={destId} class="{nativeSelect} w-full">
						<option value="" disabled>{md.pickWarehouse}</option>
						{#each warehouses.filter((w) => w.id !== warehouseId) as w (w.id)}
							<option value={w.id}>{w.name}</option>
						{/each}
					</select>
				</div>
			{/if}
			<div class="space-y-1.5">
				<Label for="doc-date">{md.date}</Label>
				<Input id="doc-date" type="date" bind:value={date} max={todayJakarta()} />
			</div>
			<div class="space-y-1.5">
				<Label for="doc-notes">{md.notes}</Label>
				<Textarea
					id="doc-notes"
					bind:value={notes}
					rows={3}
					maxlength={500}
					placeholder={md.notesPlaceholder}
				/>
			</div>
			<div class="flex flex-col gap-2">
				<Button
					onclick={() => (postOpen = true)}
					disabled={busy || lines.length === 0 || (kind === 'transfer' && !destId)}
				>
					{md.post}
				</Button>
				<Button
					variant="outline"
					onclick={saveDraft}
					disabled={busy || lines.length === 0 || (kind === 'transfer' && !destId)}
				>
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
	{@render readOnly(doc)}
{/if}

{#snippet readOnly(d: Doc)}
	<div class="space-y-4">
		<div
			class="flex flex-wrap items-center gap-x-6 gap-y-2 rounded-xl border bg-card p-4 text-sm shadow-xs"
		>
			<Badge variant={docBadge[d.status]}>{md.status[d.status]}</Badge>
			<span>
				<span class="text-muted-foreground">{md.date}:</span>
				{formatDate(d.business_date, locale.current)}
			</span>
			<span>
				<span class="text-muted-foreground">{md.warehouse}:</span>
				{'warehouse' in d ? d.warehouse : m.transfers.route(d.source_warehouse, d.dest_warehouse)}
			</span>
			<span><span class="text-muted-foreground">{md.createdBy}:</span> {d.created_name}</span>
			{#if d.posted_at}
				<span class="text-muted-foreground">
					{md.postedBy(d.posted_name, formatDateTime(d.posted_at, locale.current))}
				</span>
			{/if}
			{#if d.notes}<p class="w-full text-muted-foreground">{d.notes}</p>{/if}
		</div>
		<p class="text-sm text-muted-foreground">{md.readOnly}</p>
		<div class="overflow-hidden rounded-xl border bg-card shadow-xs">
			<Table.Root>
				<Table.Header>
					<Table.Row>
						<Table.Head>{md.product}</Table.Head>
						{#if kind === 'adjustment'}<Table.Head class="hidden sm:table-cell">
								{md.reason}
							</Table.Head>{/if}
						<Table.Head class="text-right">{md.qty}</Table.Head>
						<Table.Head class="hidden text-right md:table-cell">{md.cost}</Table.Head>
					</Table.Row>
				</Table.Header>
				<Table.Body>
					{#each d.lines as l (l.id)}
						<Table.Row>
							<Table.Cell class="whitespace-normal">
								<a href="/products/{l.item.product_id}" class="font-medium hover:underline">
									{l.item.product_name}{l.item.variant_label ? ` · ${l.item.variant_label}` : ''}
								</a>
								<p class="font-mono text-xs text-muted-foreground">
									{l.item.sku}{l.item.batch_code ? ` · ${l.item.batch_code}` : ''}{l.item
										.expiry_date
										? ` · exp ${formatDate(l.item.expiry_date, locale.current)}`
										: ''}
								</p>
								{#if 'reason' in l}
									<p class="text-xs text-muted-foreground sm:hidden">{m.stock.reasons[l.reason]}</p>
								{/if}
							</Table.Cell>
							{#if 'reason' in l}
								<Table.Cell class="hidden sm:table-cell">{m.stock.reasons[l.reason]}</Table.Cell>
							{/if}
							<Table.Cell class="text-right whitespace-nowrap tabular-nums">
								{kind === 'adjustment'
									? formatSigned(l.qty, locale.current)
									: formatQty(l.qty, locale.current)}
								<span class="text-xs text-muted-foreground">{l.item.unit_code}</span>
							</Table.Cell>
							<Table.Cell
								class="hidden text-right text-muted-foreground tabular-nums md:table-cell"
							>
								{l.unit_cost ? formatCost(l.unit_cost, locale.current) : '-'}
							</Table.Cell>
						</Table.Row>
					{/each}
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
