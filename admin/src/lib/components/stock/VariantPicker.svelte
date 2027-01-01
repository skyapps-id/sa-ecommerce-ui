<script lang="ts" module>
	import type { StockRow } from '@sa-ecommerce/api';

	/** What the list shows of an item, and what a scanned code is compared with. */
	export type PickItem = Pick<
		StockRow,
		'variant_id' | 'sku' | 'barcode' | 'product_name' | 'variant_label'
	>;

	/** Another list to pick from than the stock. */
	export interface PickSource<T> {
		key: unknown[];
		find: (search: string) => Promise<T[]>;
		/** At the right of each result. */
		note: (item: T) => string;
	}
</script>

<script lang="ts" generics="T extends PickItem = StockRow">
	import { createQuery } from '@tanstack/svelte-query';
	import SearchIcon from '@lucide/svelte/icons/search';
	import ListPlusIcon from '@lucide/svelte/icons/list-plus';
	import { toast } from 'svelte-sonner';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import ItemBrowser from './ItemBrowser.svelte';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { api, errorMessage } from '@sa-ecommerce/ui/api.js';
	import { formatQty, isBarcode } from '#lib/stock.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';

	interface Props {
		/** Shows the stock of this warehouse next to each result. */
		warehouseId?: string;
		/** `scanned`: found by an exact barcode or SKU, so it counts as one piece. */
		onpick: (row: T, scanned?: boolean) => void;
		disabled?: boolean;
		source?: PickSource<T>;
		/** The browser of all items (F2), which reads the stock. */
		browse?: boolean;
	}

	let { warehouseId = '', onpick, disabled = false, source, browse = true }: Props = $props();
	const md = $derived(t().stockDocs);

	let input = $state('');
	let search = $state('');
	let open = $state(false);
	let active = $state(0);

	$effect(() => {
		const v = input.trim();
		const timer = setTimeout(() => (search = v), 250);
		return () => clearTimeout(timer);
	});

	// Without a source T is a StockRow.
	const from = $derived(
		source ??
			({
				key: ['inventory', 'picker', warehouseId],
				find: async (text) =>
					(
						await api.admin.inventory.stock({
							search: text || undefined,
							warehouse_id: warehouseId || undefined,
							limit: 20
						})
					).list,
				note: (r) => `${formatQty(r.on_hand, locale.current)} ${r.unit_code}`
			} satisfies PickSource<StockRow> as unknown as PickSource<T>)
	);

	const resultsQ = createQuery(() => ({
		queryKey: [...from.key, search],
		queryFn: () => from.find(search),
		enabled: open
	}));
	const results = $derived(resultsQ.data ?? []);
	$effect(() => {
		void results;
		active = 0;
	});

	function pick(row: T) {
		onpick(row);
		input = '';
		search = '';
		open = false;
	}

	/**
	 * A scanner types the code and presses Enter at once, before the list has
	 * loaded: look the code up directly. The input empties first, so the next
	 * scan can start. Text that is not an exact code goes back to the list.
	 */
	async function lookup(code: string) {
		input = '';
		search = '';
		open = false;
		try {
			const rows = await from.find(code);
			const exact = isBarcode(code)
				? rows
				: rows.filter((r) => r.sku.toLowerCase() === code.toLowerCase());
			if (exact.length === 1) {
				onpick(exact[0], true);
				return;
			}
			if (isBarcode(code) && rows.length === 0) {
				toast.error(md.scanNotFound(code));
				return;
			}
			if (!input) {
				input = code;
				search = code;
				open = true;
			}
		} catch (e) {
			toast.error(errorMessage(e));
		}
	}

	let browsing = $state(false);
	/** The browser gives a stock row; a source has its own kind of item. */
	async function browsed(row: StockRow) {
		if (!source) return onpick(row as unknown as T);
		try {
			const found = (await source.find(row.sku)).find((r) => r.variant_id === row.variant_id);
			if (found) onpick(found);
			else toast.error(md.pickerEmpty);
		} catch (e) {
			toast.error(errorMessage(e));
		}
	}
	let field = $state<HTMLInputElement | null>(null);

	let quiet = false;

	/** Puts the cursor back in the search, without the list covering the form. */
	export function focus() {
		quiet = true;
		field?.focus();
		quiet = false;
	}

	function shortcut(e: KeyboardEvent) {
		if (e.key !== 'F2' || disabled || browsing || !browse) return;
		// Another dialog is open over the form.
		if (document.querySelector('[role=dialog],[role=alertdialog]')) return;
		e.preventDefault();
		open = false;
		browsing = true;
	}

	let list = $state<HTMLUListElement>();
	$effect(() => {
		list?.children[active]?.scrollIntoView({ block: 'nearest' });
	});

	function keydown(e: KeyboardEvent) {
		if (!open) {
			if (e.key === 'ArrowDown') {
				e.preventDefault();
				open = true;
			} else if (e.key === 'Enter') e.preventDefault();
			return;
		}
		if (e.key === 'Escape') {
			open = false;
			return;
		}
		// While the list still shows the previous search, Enter would add the wrong item.
		const typed = input.trim();
		if (e.key === 'Enter' && typed && (typed !== search || isBarcode(typed))) {
			e.preventDefault();
			void lookup(typed);
			return;
		}
		if (!results.length) return;
		if (e.key === 'ArrowDown') {
			e.preventDefault();
			active = (active + 1) % results.length;
		} else if (e.key === 'ArrowUp') {
			e.preventDefault();
			active = (active - 1 + results.length) % results.length;
		} else if (e.key === 'Enter') {
			e.preventDefault();
			pick(results[active]);
		}
	}
</script>

<svelte:window onkeydown={shortcut} />

<div class="flex gap-2">
	<div class="relative min-w-0 flex-1">
		<SearchIcon
			class="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
			aria-hidden="true"
		/>
		<Input
			bind:ref={field}
			type="search"
			bind:value={input}
			{disabled}
			placeholder={md.pickerPlaceholder}
			aria-label={md.addItem}
			role="combobox"
			aria-expanded={open && results.length > 0}
			aria-controls="variant-picker-list"
			aria-autocomplete="list"
			class="pl-8"
			onfocus={() => (open = !quiet)}
			onclick={() => (open = true)}
			oninput={() => (open = true)}
			onblur={() => setTimeout(() => (open = false), 150)}
			onkeydown={keydown}
		/>
		{#if open}
			<ul
				bind:this={list}
				id="variant-picker-list"
				role="listbox"
				class="absolute z-20 mt-1 max-h-80 w-full overflow-y-auto rounded-md border bg-popover p-1 shadow-md"
			>
				{#each results as r, i (r.variant_id)}
					<li role="option" aria-selected={i === active}>
						<button
							type="button"
							class="flex w-full items-center justify-between gap-3 rounded-sm px-2 py-2 text-left text-sm {i ===
							active
								? 'bg-accent text-accent-foreground'
								: 'hover:bg-accent/60'}"
							onmousedown={(e) => e.preventDefault()}
							onclick={() => pick(r)}
						>
							<span class="min-w-0">
								<span class="block truncate font-medium">
									{r.product_name}{r.variant_label ? ` · ${r.variant_label}` : ''}
								</span>
								<span class="block font-mono text-xs text-muted-foreground">
									{r.sku}{r.barcode ? ` · ${r.barcode}` : ''}
								</span>
							</span>
							<span class="shrink-0 text-xs text-muted-foreground tabular-nums">
								{from.note(r)}
							</span>
						</button>
					</li>
				{:else}
					<li class="px-2 py-3 text-center text-sm text-muted-foreground">
						{resultsQ.isFetching ? '…' : md.pickerEmpty}
					</li>
				{/each}
			</ul>
		{/if}
	</div>
	{#if browse}
		<Button
			type="button"
			variant="outline"
			class="shrink-0"
			{disabled}
			onclick={() => (browsing = true)}
		>
			<span class="sr-only sm:hidden">{md.browse}</span>
			<ListPlusIcon aria-hidden="true" />
			<span class="hidden sm:inline">{md.browse}</span>
			<kbd
				class="hidden rounded border bg-muted/50 px-1.5 font-sans text-[11px] font-normal text-muted-foreground sm:inline"
			>
				F2
			</kbd>
		</Button>
	{/if}
</div>

{#if browse}
	<ItemBrowser bind:open={browsing} {warehouseId} cost={!source} onpick={browsed} />
{/if}
