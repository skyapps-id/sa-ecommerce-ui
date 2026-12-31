<script lang="ts">
	import { goto } from '$app/navigation';
	import { createQuery, keepPreviousData, useQueryClient } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import SearchIcon from '@lucide/svelte/icons/search';
	import XIcon from '@lucide/svelte/icons/x';
	import type {
		OpnameItem,
		OpnameLine,
		StockLineInput,
		StockOpname,
		StockRow
	} from '@sa-ecommerce/api';
	import * as AlertDialog from '@sa-ecommerce/ui/components/ui/alert-dialog/index.js';
	import * as Table from '@sa-ecommerce/ui/components/ui/table/index.js';
	import { Badge } from '@sa-ecommerce/ui/components/ui/badge/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { Skeleton } from '@sa-ecommerce/ui/components/ui/skeleton/index.js';
	import { Switch } from '@sa-ecommerce/ui/components/ui/switch/index.js';
	import ImportButton from '#lib/components/ImportButton.svelte';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import DocSummary from './DocSummary.svelte';
	import VariantPicker from './VariantPicker.svelte';
	import ViewField from './ViewField.svelte';
	import OpnameCountRow from './OpnameCountRow.svelte';
	import { api, errorMessage } from '@sa-ecommerce/ui/api.js';
	import { formatDateTime } from '@sa-ecommerce/ui/format.js';
	import { docBadge, formatDate, formatQty, formatSigned, stockName } from '#lib/stock.js';
	import { useWarehouseBranch } from '#lib/branches.svelte.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';
	import { may } from '#lib/session.svelte.js';

	let { id }: { id: string } = $props();

	const queryClient = useQueryClient();
	const branchOf = useWarehouseBranch();
	const m = $derived(t());
	const md = $derived(m.stockDocs);
	const mo = $derived(m.opnames);

	const key = $derived(['inventory', 'opname', 'one', id]);
	const docQ = createQuery(() => ({
		queryKey: key,
		queryFn: () => api.admin.stockDocs.opnames.get(id)
	}));
	const doc = $derived(docQ.data);
	/** Being counted, by someone who may. */
	const draft = $derived(doc?.status === 'draft' && may('stock.opname'));

	let searchInput = $state('');
	let search = $state('');
	let uncounted = $state(true);
	$effect(() => {
		const v = searchInput.trim();
		const timer = setTimeout(() => (search = v), 300);
		return () => clearTimeout(timer);
	});

	const itemsQ = createQuery(() => ({
		queryKey: ['inventory', 'opname', 'items', id, { search, uncounted }],
		queryFn: () =>
			api.admin.stockDocs.opnames.items(id, {
				search: search || undefined,
				uncounted: uncounted || undefined
			}),
		enabled: draft,
		placeholderData: keepPreviousData
	}));

	// Picked by hand (scope "items"): shown on top until counted.
	let picked = $state<OpnameItem[]>([]);
	const items = $derived([
		...picked.filter((p) => !(itemsQ.data ?? []).some((i) => i.variant_id === p.variant_id)),
		...(itemsQ.data ?? [])
	]);

	function pick(row: StockRow) {
		if (items.some((i) => i.variant_id === row.variant_id)) return;
		picked.unshift({
			variant_id: row.variant_id,
			product_name: row.product_name,
			variant_label: row.variant_label,
			sku: row.sku,
			unit_id: '',
			unit_code: row.unit_code,
			lot_tracked: row.lot_tracked,
			on_hand: row.on_hand,
			counted: false
		});
	}

	let busy = $state(false);

	function saved(o: StockOpname) {
		queryClient.setQueryData(key, o);
		void queryClient.invalidateQueries({ queryKey: ['inventory', 'opname', 'items', id] });
		void queryClient.invalidateQueries({ queryKey: ['inventory', 'opnames'] });
	}

	async function record(line: StockLineInput): Promise<boolean> {
		busy = true;
		try {
			const o = await api.admin.stockDocs.opnames.count(id, { lines: [line] });
			picked = picked.filter((p) => p.variant_id !== line.variant_id);
			saved(o);
			toast.success(mo.recorded);
			return true;
		} catch (e) {
			toast.error(errorMessage(e));
			return false;
		} finally {
			busy = false;
		}
	}

	async function removeLine(l: OpnameLine) {
		busy = true;
		try {
			saved(await api.admin.stockDocs.opnames.count(id, { remove: [l.id] }));
		} catch (e) {
			toast.error(errorMessage(e));
		} finally {
			busy = false;
		}
	}

	let postOpen = $state(false);
	let cancelOpen = $state(false);
	let deleteOpen = $state(false);

	async function run(action: 'post' | 'cancel' | 'delete') {
		busy = true;
		try {
			if (action === 'delete') {
				await api.admin.stockDocs.opnames.remove(id);
				void queryClient.invalidateQueries({ queryKey: ['inventory', 'opnames'] });
				toast.success(md.deleted);
				await goto('/stock-opnames');
				return;
			}
			const o =
				action === 'post'
					? await api.admin.stockDocs.opnames.post(id)
					: await api.admin.stockDocs.opnames.cancel(id);
			saved(o);
			if (action === 'post') {
				void queryClient.invalidateQueries({ queryKey: ['inventory'] });
				void queryClient.invalidateQueries({ queryKey: ['products'] });
				toast.success(md.posted(o.number ?? ''));
			} else toast.success(md.cancelled);
		} catch (e) {
			toast.error(errorMessage(e));
		} finally {
			busy = false;
			postOpen = cancelOpen = deleteOpen = false;
		}
	}

	const title = $derived(doc ? mo.title1(doc.number ?? md.draftNumber) : mo.title);
	const diffs = $derived((doc?.lines ?? []).filter((l) => Number(l.diff) !== 0).length);
</script>

<PageHeader {title} back={{ href: '/stock-opnames', label: md.back }}>
	{#snippet actions()}
		{#if draft}<ImportButton kind="stock-opnames" opnameId={id} />{/if}
	{/snippet}
</PageHeader>

{#if docQ.isPending}
	<Skeleton class="h-64 w-full" />
{:else if docQ.isError}
	<p class="text-destructive">{errorMessage(docQ.error)}</p>
{:else if doc}
	<section class="rounded-xl border bg-card p-4 shadow-xs" aria-label={md.warehouse}>
		<div class="mb-3"><Badge variant={docBadge[doc.status]}>{md.status[doc.status]}</Badge></div>
		<dl class="grid gap-x-4 gap-y-3 sm:grid-cols-2 lg:grid-cols-4">
			<ViewField label={m.branches.branch} value={branchOf(doc.warehouse_id)} />
			<ViewField label={md.warehouse} value={doc.warehouse} />
			<ViewField label={md.date} value={formatDate(doc.business_date, locale.current)} />
			<ViewField
				label={mo.scope}
				value={`${mo.scopes[doc.scope]}${doc.category_name ? ` · ${doc.category_name}` : ''}`}
			/>
			<ViewField label={md.notes} value={doc.notes} wrapClass="sm:col-span-2 lg:col-span-4" />
		</dl>
		<p class="mt-3 text-xs text-muted-foreground">
			{md.createdBy}: {doc.created_name}{doc.posted_at
				? ` · ${md.postedBy(doc.posted_name, formatDateTime(doc.posted_at, locale.current))}`
				: ''}
		</p>
	</section>

	<div class={cn('grid items-start gap-4', draft && 'xl:grid-cols-2')}>
		{#if draft}
			<section
				class="min-w-0 space-y-3 rounded-xl border bg-card p-4 shadow-xs"
				aria-labelledby="to-count"
			>
				<h2 id="to-count" class="text-base font-semibold">{mo.toCount}</h2>
				<p class="text-sm text-muted-foreground">{mo.systemHint}</p>
				{#if doc.scope === 'items'}
					<VariantPicker warehouseId={doc.warehouse_id} onpick={pick} disabled={busy} />
				{/if}
				<div class="flex flex-wrap items-center gap-3">
					<div class="relative w-full sm:max-w-xs">
						<SearchIcon
							class="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
							aria-hidden="true"
						/>
						<Input
							type="search"
							bind:value={searchInput}
							placeholder={m.inventory.searchPlaceholder}
							aria-label={m.inventory.searchLabel}
							class="pl-8"
						/>
					</div>
					<label class="flex items-center gap-2 text-sm">
						<Switch bind:checked={uncounted} />
						{mo.uncountedOnly}
					</label>
				</div>
				{#if itemsQ.isPending}
					<Skeleton class="h-32 w-full" />
				{:else if itemsQ.isError}
					<p class="text-destructive">{errorMessage(itemsQ.error)}</p>
				{:else if items.length === 0}
					<p class="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
						{m.inventory.noMatch}
					</p>
				{:else}
					<ul class="space-y-2">
						{#each items as item (item.variant_id)}
							<OpnameCountRow {item} warehouseId={doc.warehouse_id} {busy} onrecord={record} />
						{/each}
					</ul>
					{#if (itemsQ.data?.length ?? 0) >= 200}
						<p class="text-xs text-muted-foreground">{mo.itemsLimit}</p>
					{/if}
				{/if}
			</section>
		{/if}

		<div class={cn('min-w-0 space-y-4', draft && 'xl:sticky xl:top-4')}>
			<section
				class="min-w-0 space-y-3 rounded-xl border bg-card p-4 shadow-xs"
				aria-labelledby="counted"
			>
				<h2 id="counted" class="flex items-baseline gap-2 text-base font-semibold">
					{mo.countedLines}
					<span class="text-sm font-normal text-muted-foreground">
						{mo.countedN(doc.lines.length)}
					</span>
				</h2>
				<div class="overflow-hidden rounded-lg border">
					<Table.Root>
						<Table.Header>
							<Table.Row>
								<Table.Head>{md.product}</Table.Head>
								<Table.Head class="hidden text-right sm:table-cell">{mo.system}</Table.Head>
								<Table.Head class="text-right">{mo.counted}</Table.Head>
								<Table.Head class="text-right">{mo.diff}</Table.Head>
								{#if draft}<Table.Head class="w-0">
										<span class="sr-only">{m.common.actions}</span>
									</Table.Head>{/if}
							</Table.Row>
						</Table.Header>
						<Table.Body>
							{#each doc.lines as l (l.id)}
								<Table.Row>
									<Table.Cell class="whitespace-normal">
										<span class="font-medium">
											{stockName(l.item.product_name, l.item.variant_label)}
										</span>
										<p class="font-mono text-xs text-muted-foreground">
											{l.item.sku}{l.item.batch_code ? ` · ${l.item.batch_code}` : ''}
										</p>
										<p class="text-xs text-muted-foreground sm:hidden">
											{mo.system}: {formatQty(l.system_qty, locale.current)}
										</p>
									</Table.Cell>
									<Table.Cell class="hidden text-right tabular-nums sm:table-cell">
										{formatQty(l.system_qty, locale.current)}
									</Table.Cell>
									<Table.Cell class="text-right tabular-nums">
										{formatQty(l.counted_qty, locale.current)}
										<span class="text-xs text-muted-foreground">{l.item.unit_code}</span>
									</Table.Cell>
									<Table.Cell
										class={cn(
											'text-right font-semibold tabular-nums',
											Number(l.diff) > 0 && 'text-success-text',
											Number(l.diff) < 0 && 'text-destructive'
										)}
									>
										{formatSigned(l.diff, locale.current)}
									</Table.Cell>
									{#if draft}
										<Table.Cell>
											<Button
												variant="ghost"
												size="icon-sm"
												class="text-muted-foreground"
												disabled={busy}
												aria-label={md.removeLine(
													stockName(l.item.product_name, l.item.variant_label)
												)}
												onclick={() => removeLine(l)}
											>
												<XIcon aria-hidden="true" />
											</Button>
										</Table.Cell>
									{/if}
								</Table.Row>
							{:else}
								<Table.Row>
									<Table.Cell colspan={5} class="py-8 text-center text-muted-foreground">
										{mo.nothingCounted}
									</Table.Cell>
								</Table.Row>
							{/each}
						</Table.Body>
					</Table.Root>
				</div>
			</section>

			<DocSummary
				saved
				{busy}
				ready={doc.lines.length > 0}
				onpost={draft ? () => (postOpen = true) : undefined}
				oncancel={() => (cancelOpen = true)}
				ondelete={() => (deleteOpen = true)}
			>
				<dl class="space-y-1.5 text-sm">
					<div class="flex justify-between gap-2">
						<dt class="text-muted-foreground">{mo.countedLines}</dt>
						<dd class="tabular-nums">{md.itemsN(doc.lines.length)}</dd>
					</div>
					<div class="flex justify-between gap-2">
						<dt class="text-muted-foreground">{mo.diffLines}</dt>
						<dd class="tabular-nums">{md.itemsN(diffs)}</dd>
					</div>
				</dl>
			</DocSummary>
		</div>
	</div>
{/if}

{#snippet confirm(
	open: boolean,
	setOpen: (v: boolean) => void,
	title: string,
	body: string,
	action: string,
	which: 'post' | 'cancel' | 'delete'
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
					class={which === 'post' ? '' : 'bg-destructive text-white hover:bg-destructive/90'}
					onclick={() => run(which)}
				>
					{action}
				</AlertDialog.Action>
			</AlertDialog.Footer>
		</AlertDialog.Content>
	</AlertDialog.Root>
{/snippet}

{@render confirm(postOpen, (v) => (postOpen = v), md.postTitle, mo.postBody, md.post, 'post')}
{@render confirm(
	cancelOpen,
	(v) => (cancelOpen = v),
	md.cancelTitle,
	md.cancelBody,
	md.cancelDoc,
	'cancel'
)}
{@render confirm(
	deleteOpen,
	(v) => (deleteOpen = v),
	md.deleteTitle,
	md.deleteBody,
	md.deleteDoc,
	'delete'
)}
