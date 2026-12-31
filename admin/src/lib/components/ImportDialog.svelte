<script lang="ts">
	import { goto } from '$app/navigation';
	import { createQuery, useQueryClient } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import DownloadIcon from '@lucide/svelte/icons/download';
	import FileUpIcon from '@lucide/svelte/icons/file-up';
	import LoaderCircleIcon from '@lucide/svelte/icons/loader-circle';
	import type { ImportFields, ImportKind, ImportResult, ImportRow } from '@sa-ecommerce/api';
	import * as Dialog from '@sa-ecommerce/ui/components/ui/dialog/index.js';
	import { Badge } from '@sa-ecommerce/ui/components/ui/badge/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { Label } from '@sa-ecommerce/ui/components/ui/label/index.js';
	import { api, errorMessage } from '@sa-ecommerce/ui/api.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';
	import { saveBlob } from '#lib/export.js';
	import {
		MAX_IMPORT_BYTES,
		fileProblem,
		listSeparator,
		rowProblem,
		rowValues,
		templateCsv
	} from '#lib/imports.js';
	import { formatQty, nativeSelect, todayJakarta } from '#lib/stock.js';
	import { useBranches } from '#lib/branches.svelte.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';

	interface Props {
		open: boolean;
		kind: ImportKind;
		/** The draft stock opname to fill; without it an import makes a new one. */
		opnameId?: string;
	}

	let { open = $bindable(), kind, opnameId }: Props = $props();

	const queryClient = useQueryClient();
	const m = $derived(t());
	const mi = $derived(m.imports);
	const n = (v: number) => formatQty(v, locale.current);

	const stock = $derived(kind === 'stock-adjustments' || kind === 'stock-opnames');
	/** A new document needs to know where and when. */
	const asks = $derived(stock && !opnameId);

	let warehouseId = $state('');
	let date = $state(todayJakarta());
	let notes = $state('');
	const branches = useBranches();
	const warehousesQ = createQuery(() => ({
		queryKey: ['inventory', 'warehouses'],
		queryFn: () => api.admin.inventory.warehouses(),
		enabled: open && asks
	}));
	const warehouses = $derived((warehousesQ.data ?? []).filter((w) => w.is_active));
	$effect(() => {
		if (open && !warehouseId && warehouses.length) {
			warehouseId = (warehouses.find((w) => w.is_online) ?? warehouses[0]).id;
		}
	});
	const fields = $derived<ImportFields>(
		asks ? { warehouse_id: warehouseId, business_date: date, notes: notes.trim() } : {}
	);

	const templateQ = createQuery(() => ({
		queryKey: ['imports', kind, 'template'],
		queryFn: () => api.admin.imports.template(kind),
		enabled: open,
		staleTime: Infinity
	}));

	let file = $state.raw<File | null>(null);
	let result = $state.raw<ImportResult | null>(null);
	let busy = $state<'' | 'template' | 'check' | 'save'>('');
	let error = $state('');
	let over = $state(false);
	let filter = $state<'' | ImportRow['status']>('');
	/** Counts the files picked: an answer about an earlier one is dropped. */
	let turn = 0;

	function reset() {
		turn++;
		file = result = null;
		busy = error = filter = '';
	}

	function setOpen(v: boolean) {
		// Closing does not stop what the server is saving.
		if (!v && busy === 'save') return;
		open = v;
		if (!v) reset();
	}

	const explain = (e: unknown) => fileProblem(e, mi) || errorMessage(e);

	async function download() {
		busy = 'template';
		try {
			const tpl = await api.admin.imports.template(kind, opnameId);
			const csv = templateCsv(tpl, listSeparator(navigator.language));
			saveBlob(new Blob([csv], { type: 'text/csv;charset=utf-8' }), `${kind}.csv`);
		} catch (e) {
			toast.error(errorMessage(e));
		} finally {
			busy = '';
		}
	}

	async function check(picked: File | undefined) {
		if (!picked || busy) return;
		reset();
		if (asks && !warehouseId) {
			error = mi.pickWarehouse;
			return;
		}
		if (picked.size > MAX_IMPORT_BYTES) {
			error = mi.file.too_large;
			return;
		}
		const mine = turn;
		file = picked;
		busy = 'check';
		try {
			// Its bytes as they are now: what was checked is what gets imported.
			const copy = new File([await picked.arrayBuffer()], picked.name);
			const res = await api.admin.imports.preview(kind, copy, fields, opnameId);
			if (mine !== turn) return;
			file = copy;
			result = res;
			filter = res.failed > 0 ? 'error' : '';
		} catch (e) {
			if (mine !== turn) return;
			file = null;
			error = e instanceof DOMException ? mi.file.no_file : explain(e);
		} finally {
			if (mine === turn) busy = '';
		}
	}

	const ready = $derived(result ? result.created + result.updated : 0);
	const blocked = $derived(stock && !!result?.failed);

	function refresh() {
		const keys = {
			categories: ['categories'],
			products: ['products'],
			suppliers: ['purchasing'],
			'stock-adjustments': ['inventory'],
			'stock-opnames': ['inventory']
		};
		void queryClient.invalidateQueries({ queryKey: keys[kind] });
		// New products may come with stock.
		if (kind === 'products') void queryClient.invalidateQueries({ queryKey: ['inventory'] });
	}

	async function save() {
		if (!file) return;
		busy = 'save';
		error = '';
		try {
			const res = await api.admin.imports.run(kind, file, fields, opnameId);
			refresh();
			if (!res.saved) {
				// Something changed since the check.
				result = res;
				filter = res.failed > 0 ? 'error' : '';
				return;
			}
			toast.success(mi.done(n(res.created), n(res.updated)) + (stock ? ` ${mi.draftReady}` : ''));
			if (stock || res.failed === 0) {
				open = false;
				reset();
				if (stock && !opnameId) await goto(`/${kind}/${res.document_id}`);
				return;
			}
			result = res;
			filter = 'error';
		} catch (e) {
			error = explain(e);
			// It may have been saved before the answer got lost.
			refresh();
		} finally {
			busy = '';
		}
	}

	/** A long file would make the page slow. */
	const SHOWN = 200;
	const matching = $derived((result?.rows ?? []).filter((r) => !filter || r.status === filter));
	const badge = { new: 'success', update: 'secondary', error: 'destructive' } as const;
	const tabs = $derived(
		result
			? [
					{ value: '' as const, label: mi.all, count: result.rows.length },
					{ value: 'new' as const, label: mi.status.new, count: result.created },
					{ value: 'update' as const, label: mi.status.update, count: result.updated },
					{ value: 'error' as const, label: mi.status.error, count: result.failed }
				].filter((x) => x.value === '' || x.count > 0)
			: []
	);
</script>

<Dialog.Root bind:open={() => open, setOpen}>
	<Dialog.Content
		class={cn(
			'max-h-[calc(100dvh-2rem)] gap-5',
			result ? 'grid-rows-[auto_minmax(0,1fr)_auto] sm:max-w-4xl' : 'overflow-y-auto sm:max-w-2xl'
		)}
	>
		<Dialog.Header class="pr-8">
			<Dialog.Title>{mi.title[kind]}</Dialog.Title>
			<Dialog.Description class="wrap-anywhere">
				{result && file ? file.name : opnameId ? mi.aboutDraft : mi.about[kind]}
			</Dialog.Description>
		</Dialog.Header>

		{#if result}
			{@render preview(result)}
		{:else}
			<div class="min-w-0 space-y-5">
				{#if asks}
					<div class="grid gap-4 sm:grid-cols-2">
						<div class="space-y-1.5">
							<Label for="import-warehouse">{m.stockDocs.warehouse}</Label>
							<select
								id="import-warehouse"
								bind:value={warehouseId}
								disabled={!!busy}
								class="{nativeSelect} w-full"
							>
								{#each warehouses as w (w.id)}
									<option value={w.id}>
										{branches.place(w)}{w.is_online ? ` (${m.stock.online})` : ''}
									</option>
								{/each}
							</select>
						</div>
						<div class="space-y-1.5">
							<Label for="import-date">{m.stockDocs.date}</Label>
							<Input
								id="import-date"
								type="date"
								bind:value={date}
								max={todayJakarta()}
								disabled={!!busy}
							/>
						</div>
						<div class="space-y-1.5 sm:col-span-2">
							<Label for="import-notes">{m.stockDocs.notes}</Label>
							<Input
								id="import-notes"
								bind:value={notes}
								maxlength={500}
								placeholder={m.stockDocs.notesPlaceholder}
								disabled={!!busy}
							/>
						</div>
					</div>
				{/if}

				<section class="space-y-3 rounded-lg border p-4" aria-labelledby="import-step1">
					<div class="flex flex-wrap items-center justify-between gap-3">
						<h3 id="import-step1" class="font-semibold">1. {mi.step1}</h3>
						<Button variant="outline" size="sm" onclick={download} disabled={!!busy}>
							<DownloadIcon aria-hidden="true" />{opnameId ? mi.countSheet : mi.template}
						</Button>
					</div>
					<p class="text-muted-foreground">
						{mi.hint[kind]}{kind === 'categories' ? '' : ` ${mi.excel}`}
					</p>
					<details>
						<summary class="w-fit cursor-pointer font-medium">{mi.columns}</summary>
						<ul class="mt-3 grid gap-x-6 gap-y-1.5 sm:grid-cols-2">
							{#each templateQ.data?.columns ?? [] as c (c.name)}
								<li class="flex min-w-0 flex-wrap items-baseline gap-x-2">
									<code class="text-xs">{c.name}</code>
									<span class="text-xs text-muted-foreground">
										{mi.fields[c.name] ?? ''}{c.required ? ` · ${mi.required}` : ''}
									</span>
								</li>
							{/each}
						</ul>
					</details>
				</section>

				<section class="space-y-3 rounded-lg border p-4" aria-labelledby="import-step2">
					<h3 id="import-step2" class="font-semibold">2. {mi.step2}</h3>
					<label
						class={cn(
							'flex cursor-pointer flex-col items-center gap-2 rounded-lg border border-dashed px-4 py-8 text-center transition-colors has-focus-visible:border-ring has-focus-visible:ring-[3px] has-focus-visible:ring-ring/50',
							over ? 'border-primary bg-primary/5' : 'hover:bg-muted/50',
							busy && 'pointer-events-none opacity-60'
						)}
						ondragover={(e) => {
							e.preventDefault();
							over = true;
						}}
						ondragleave={() => (over = false)}
						ondrop={(e) => {
							e.preventDefault();
							over = false;
							void check(e.dataTransfer?.files[0]);
						}}
					>
						<input
							type="file"
							accept=".csv,.txt,.tsv,text/csv"
							class="sr-only"
							disabled={!!busy}
							onchange={(e) => {
								const f = e.currentTarget.files?.[0];
								void check(f);
								// So that the same file can be picked again once it is fixed.
								e.currentTarget.value = '';
							}}
						/>
						{#if busy === 'check'}
							<LoaderCircleIcon
								class="size-6 animate-spin text-muted-foreground"
								aria-hidden="true"
							/>
							<span class="wrap-anywhere" role="status">{mi.checking(file?.name ?? '')}</span>
						{:else}
							<FileUpIcon class="size-6 text-muted-foreground" aria-hidden="true" />
							<span class="hidden font-medium sm:inline">{mi.drop}</span>
							<span class="font-medium text-primary underline underline-offset-4">{mi.browse}</span>
						{/if}
						<span class="text-xs text-muted-foreground">{mi.limits}</span>
					</label>
					{#if error}<p role="alert" class="text-destructive">{error}</p>{/if}
				</section>
			</div>
		{/if}
	</Dialog.Content>
</Dialog.Root>

{#snippet preview(res: ImportResult)}
	<div class="flex min-h-0 min-w-0 flex-col gap-3">
		<div class="flex flex-wrap gap-2" role="group" aria-label={mi.result}>
			{#each tabs as tab (tab.value)}
				<Button
					size="sm"
					variant="outline"
					class={filter === tab.value
						? 'border-primary bg-primary/10 hover:bg-primary/15 dark:border-primary dark:bg-primary/20 dark:hover:bg-primary/25'
						: ''}
					aria-pressed={filter === tab.value}
					onclick={() => (filter = tab.value)}
				>
					{tab.label}
					<span class="text-muted-foreground tabular-nums">{n(tab.count)}</span>
				</Button>
			{/each}
		</div>
		<!-- svelte-ignore a11y_no_noninteractive_tabindex (scrolled with the keyboard) -->
		<div
			class="min-h-0 overflow-y-auto rounded-lg border outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
			tabindex="0"
			role="region"
			aria-label={mi.result}
		>
			<table class="w-full">
				<thead class="sticky top-0 z-10 bg-popover text-left shadow-[0_1px_0_var(--border)]">
					<tr>
						<th scope="col" class="w-0 px-3 py-2 text-right font-medium">{mi.line}</th>
						<th scope="col" class="px-3 py-2 font-medium">{mi.data}</th>
						<th scope="col" class="hidden px-3 py-2 font-medium md:table-cell">{mi.details}</th>
						<th scope="col" class="hidden px-3 py-2 font-medium md:table-cell">{mi.result}</th>
					</tr>
				</thead>
				<tbody class="divide-y">
					{#each matching.slice(0, SHOWN) as r (r.line)}
						<tr class="align-top">
							<td class="px-3 py-2.5 text-right text-muted-foreground tabular-nums">{r.line}</td>
							<td class="px-3 py-2.5 wrap-anywhere">
								<p class="font-medium">{r.name || r.code || '-'}</p>
								{#if r.name && r.code}
									<p class="font-mono text-xs text-muted-foreground">{r.code}</p>
								{/if}
								<div class="mt-1 space-y-1.5 md:hidden">
									{@render values(r)}
									{@render outcome(r)}
								</div>
							</td>
							<td class="hidden px-3 py-2.5 wrap-anywhere md:table-cell">{@render values(r)}</td>
							<td class="hidden w-72 px-3 py-2.5 md:table-cell">{@render outcome(r)}</td>
						</tr>
					{:else}
						<tr>
							<td colspan="4" class="px-3 py-8 text-center text-muted-foreground">{mi.nothing}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
		<div class="space-y-1 text-muted-foreground empty:hidden">
			{#if matching.length > SHOWN}<p>{mi.more(n(SHOWN), n(matching.length))}</p>{/if}
			{#if res.ignored.length > 0}<p>{mi.ignored(res.ignored.join(', '))}</p>{/if}
			{#if res.blank > 0}<p>{mi.blank(n(res.blank))}</p>{/if}
		</div>
		{#if error}<p role="alert" class="text-destructive">{error}</p>{/if}
	</div>

	<div class="flex flex-wrap items-center justify-end gap-3">
		<p class="min-w-48 flex-1 {blocked || res.saved ? '' : 'text-muted-foreground'}" role="status">
			{#if busy === 'save'}
				{mi.saveWait}
			{:else if res.saved}
				{mi.leftOver(n(res.failed))}
			{:else if blocked}
				{mi.fixBad(n(res.failed))}
			{:else if res.failed > 0 && ready > 0}
				{mi.skipBad(n(res.failed))}
			{/if}
		</p>
		<div class="flex flex-wrap gap-2 max-sm:w-full max-sm:*:flex-1">
			<Button variant="outline" onclick={reset} disabled={busy === 'save'}>{mi.another}</Button>
			{#if res.saved}
				<Button onclick={() => setOpen(false)}>{mi.close}</Button>
			{:else}
				<Button onclick={save} disabled={!!busy || blocked || ready === 0}>
					{#if busy === 'save'}
						<LoaderCircleIcon class="animate-spin" aria-hidden="true" />{mi.saving}
					{:else}
						{mi.save(n(ready))}
					{/if}
				</Button>
			{/if}
		</div>
	</div>
{/snippet}

{#snippet outcome(r: ImportRow)}
	<Badge variant={badge[r.status]}>{mi.status[r.status]}</Badge>
	{#if r.status === 'error'}
		<p class="mt-1 text-destructive">{rowProblem(r, mi)}</p>
	{:else if r.note === 'stock_skipped'}
		<p class="mt-1 text-xs text-muted-foreground">{mi.stockSkipped}</p>
	{/if}
{/snippet}

{#snippet values(r: ImportRow)}
	<dl class="flex flex-wrap gap-x-4 gap-y-0.5 text-xs">
		{#each rowValues(r, kind === 'stock-adjustments', m, locale.current) as v (v.key)}
			<div class="flex gap-1">
				<dt class="text-muted-foreground">{v.label}</dt>
				<dd class="tabular-nums">{v.value}</dd>
			</div>
		{/each}
	</dl>
{/snippet}
