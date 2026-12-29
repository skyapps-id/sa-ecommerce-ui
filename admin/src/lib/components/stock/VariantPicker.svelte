<script lang="ts">
	import { createQuery } from '@tanstack/svelte-query';
	import SearchIcon from '@lucide/svelte/icons/search';
	import type { StockRow } from '@sa-ecommerce/api';
	import { toast } from 'svelte-sonner';
	import { Input } from '#lib/components/ui/input/index.js';
	import { api, errorMessage } from '#lib/api.js';
	import { formatQty, isBarcode } from '#lib/stock.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';

	interface Props {
		/** Shows the stock of this warehouse next to each result. */
		warehouseId?: string;
		/** `scanned`: found by an exact barcode or SKU, so it counts as one piece. */
		onpick: (row: StockRow, scanned?: boolean) => void;
		disabled?: boolean;
	}

	let { warehouseId = '', onpick, disabled = false }: Props = $props();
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

	const resultsQ = createQuery(() => ({
		queryKey: ['inventory', 'picker', { search, warehouseId }],
		queryFn: () =>
			api.admin.inventory.stock({
				search: search || undefined,
				warehouse_id: warehouseId || undefined,
				limit: 20
			}),
		enabled: open
	}));
	const results = $derived(resultsQ.data?.list ?? []);
	$effect(() => {
		void results;
		active = 0;
	});

	function pick(row: StockRow) {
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
			const { list: rows } = await api.admin.inventory.stock({
				search: code,
				warehouse_id: warehouseId || undefined,
				limit: 20
			});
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

<div class="relative">
	<SearchIcon
		class="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
		aria-hidden="true"
	/>
	<Input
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
		onfocus={() => (open = true)}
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
							{formatQty(r.on_hand, locale.current)}
							{r.unit_code}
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
