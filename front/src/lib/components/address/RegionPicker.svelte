<script lang="ts" module>
	import type { Region } from '@sa-ecommerce/api';

	// Region lists never change during a visit: fetch each one once.
	const cache = new Map<string, Promise<Region[]>>();

	export function loadRegions(parent: string): Promise<Region[]> {
		let p = cache.get(parent);
		if (!p) {
			p = fetch(parent ? `/api/regions?parent=${encodeURIComponent(parent)}` : '/api/regions').then(
				(r) => {
					if (!r.ok) throw new Error(`regions ${r.status}`);
					return r.json() as Promise<Region[]>;
				}
			);
			p.catch(() => cache.delete(parent));
			cache.set(parent, p);
		}
		return p;
	}

	/** Ancestors of a code, province first: 31.71.01.1001 → 31, 31.71, 31.71.01, itself. */
	export function pathCodes(code: string): string[] {
		const parts = code.split('.');
		return parts.map((_, i) => parts.slice(0, i + 1).join('.'));
	}
</script>

<script lang="ts">
	import { onMount, tick } from 'svelte';
	import ChevronDown from '@lucide/svelte/icons/chevron-down';
	import Check from '@lucide/svelte/icons/check';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { cn } from '#lib/utils.js';
	import { t } from '#lib/i18n/page.js';

	interface Props {
		id: string;
		/** Village code; the hidden form field region_code. */
		value?: string;
		/** Already translated error text. */
		error?: string;
		/**
		 * A village is known: picked by the shopper (picked), or restored from
		 * the saved code. city carries the map centre.
		 */
		onselect?: (village: Region, city: Region | undefined, picked: boolean) => void;
	}

	let { id, value = $bindable(''), error, onselect }: Props = $props();

	const m = $derived(t().addresses);
	const LEVELS = 4;

	let open = $state(false);
	let path = $state<Region[]>([]); // chosen so far, province first
	let level = $state(0); // the tab on show
	let options = $state<Region[]>([]);
	let loading = $state(false);
	let failed = $state(false);
	let filter = $state('');
	let filterInput = $state<HTMLInputElement | null>(null);

	// The server's complaint is stale once a village is chosen.
	const shownError = $derived(value ? undefined : error);
	const summary = $derived(path.length ? path.map((r) => r.name).join(', ') : '');
	const shown = $derived.by(() => {
		const q = filter.trim().toLowerCase();
		return q ? options.filter((r) => r.name.toLowerCase().includes(q)) : options;
	});

	let tabs = $state<HTMLDivElement | null>(null);

	async function show(i: number) {
		level = i;
		filter = '';
		// Long names push later tabs off a phone screen: keep the current one in view.
		tick().then(() =>
			tabs
				?.querySelector('[aria-selected="true"]')
				?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
		);
		failed = false;
		loading = true;
		try {
			options = await loadRegions(i === 0 ? '' : path[i - 1].code);
		} catch {
			failed = true;
			options = [];
		} finally {
			loading = false;
		}
		filterInput?.focus();
	}

	function choose(r: Region) {
		path = [...path.slice(0, level), r];
		if (level < LEVELS - 1) {
			value = '';
			show(level + 1);
			return;
		}
		value = r.code;
		open = false;
		onselect?.(r, path[1], true);
	}

	function toggle() {
		open = !open;
		if (open) show(Math.min(path.length, LEVELS - 1));
	}

	// Editing: rebuild the chosen path from the saved code.
	onMount(async () => {
		if (!value) return;
		const codes = pathCodes(value);
		try {
			const lists = await Promise.all(
				codes.map((_, i) => loadRegions(i === 0 ? '' : codes[i - 1]))
			);
			const found = lists.map((list, i) => list.find((r) => r.code === codes[i]));
			if (found.every(Boolean)) {
				path = found as Region[];
				onselect?.(path[3], path[1], false);
			}
		} catch {
			// Shown as unchosen; picking again still works.
		}
	});
</script>

<div class="min-w-0 space-y-1.5">
	<span id="{id}-label" class="block text-sm font-medium">{m.region}</span>
	<input type="hidden" name="region_code" {value} />
	<button
		{id}
		type="button"
		class={cn(
			'flex min-h-11 w-full items-center justify-between gap-2 rounded-md border border-input bg-transparent px-3 py-2 text-left text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50',
			shownError && 'border-destructive ring-3 ring-destructive/20'
		)}
		aria-labelledby="{id}-label {id}"
		aria-expanded={open}
		aria-controls="{id}-panel"
		aria-describedby={shownError ? `${id}-error` : undefined}
		onclick={toggle}
	>
		<span class={cn('min-w-0 break-words', summary && value ? '' : 'text-muted-foreground')}>
			{summary || m.regionPlaceholder}
		</span>
		<ChevronDown class={cn('size-4 shrink-0 transition-transform', open && 'rotate-180')} />
	</button>
	{#if shownError}<p id="{id}-error" class="text-sm text-destructive">{shownError}</p>{/if}

	{#if open}
		<div id="{id}-panel" class="min-w-0 rounded-md border bg-popover p-2 shadow-sm">
			<div bind:this={tabs} class="flex gap-1 overflow-x-auto border-b pb-2" role="tablist">
				{#each m.regionLevels as name, i (i)}
					<button
						type="button"
						role="tab"
						aria-selected={level === i}
						disabled={i > path.length}
						class={cn(
							'shrink-0 rounded-md px-3 py-2 text-sm whitespace-nowrap disabled:opacity-40',
							level === i ? 'bg-primary/10 font-semibold text-primary' : 'hover:bg-muted'
						)}
						onclick={() => show(i)}
					>
						{path[i]?.name ?? name}
					</button>
				{/each}
			</div>
			<div class="py-2">
				<Input
					bind:ref={filterInput}
					bind:value={filter}
					class="h-10"
					placeholder={m.regionFilter(m.regionLevels[level])}
					aria-label={m.regionFilter(m.regionLevels[level])}
					aria-controls="{id}-options"
				/>
			</div>
			<div id="{id}-options" class="max-h-64 overflow-y-auto" role="tabpanel" aria-busy={loading}>
				{#if loading}
					<p class="p-3 text-sm text-muted-foreground">{m.regionLoading}</p>
				{:else if failed}
					<div class="flex items-center gap-3 p-3 text-sm">
						<span class="text-destructive">{m.regionFailed}</span>
						<Button variant="outline" size="sm" onclick={() => show(level)}>{m.retry}</Button>
					</div>
				{:else if shown.length === 0}
					<p class="p-3 text-sm text-muted-foreground">{m.regionNoMatch}</p>
				{:else}
					<ul>
						{#each shown as r (r.code)}
							<li>
								<button
									type="button"
									class="flex min-h-11 w-full items-center justify-between gap-2 rounded-md px-3 text-left text-sm hover:bg-muted focus-visible:bg-muted focus-visible:outline-none"
									aria-current={path[level]?.code === r.code ? 'true' : undefined}
									onclick={() => choose(r)}
								>
									<span>{r.name}</span>
									{#if r.postal_code}
										<span class="text-muted-foreground">{r.postal_code}</span>
									{:else if path[level]?.code === r.code}
										<Check class="size-4 text-primary" />
									{/if}
								</button>
							</li>
						{/each}
					</ul>
				{/if}
			</div>
		</div>
	{/if}
</div>
