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
	import { onMount } from 'svelte';
	import ChevronDown from '@lucide/svelte/icons/chevron-down';
	import Check from '@lucide/svelte/icons/check';
	import Search from '@lucide/svelte/icons/search';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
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

	// The server's complaint is stale once a village is chosen, and noise while choosing.
	const shownError = $derived(value || open ? undefined : error);
	const summary = $derived(path.length ? path.map((r) => r.name).join(', ') : '');
	// Steps on show: those chosen, and the one being chosen.
	const steps = $derived(
		Array.from({ length: Math.min(LEVELS, Math.max(path.length, level + 1)) }, (_, i) => i)
	);
	const shown = $derived.by(() => {
		const q = filter.trim().toLowerCase();
		return q ? options.filter((r) => r.name.toLowerCase().includes(q)) : options;
	});

	async function show(i: number) {
		level = i;
		filter = '';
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
			'flex min-h-11 w-full items-center justify-between gap-2 rounded-md border border-input bg-transparent px-3 py-2 text-left text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:min-h-9 md:py-1.5',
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
			<!-- Chosen levels as steps (as marketplaces do): tap one to choose it again. -->
			<ol class="px-1 pb-2" aria-label={m.region}>
				{#each steps as i (i)}
					<li class="relative">
						{#if i < steps.length - 1}
							<span
								class="absolute top-[1.375rem] -bottom-[1.375rem] left-[0.6875rem] w-px bg-primary/40"
								aria-hidden="true"
							></span>
						{/if}
						<button
							type="button"
							class={cn(
								'flex min-h-11 w-full items-center gap-3 rounded-md px-0.5 text-left text-sm',
								level === i ? 'cursor-default' : 'hover:bg-muted'
							)}
							aria-current={level === i ? 'step' : undefined}
							onclick={() => level !== i && show(i)}
						>
							<span
								class={cn(
									'relative z-10 grid size-5 shrink-0 place-items-center rounded-full border-2',
									level === i
										? 'border-primary bg-background ring-4 ring-primary/15'
										: 'border-primary bg-primary'
								)}
								aria-hidden="true"
							></span>
							<span class="min-w-0 flex-1">
								<span class="block text-xs text-muted-foreground">{m.regionLevels[i]}</span>
								<span
									class={cn(
										'block break-words',
										level === i ? 'font-semibold text-primary' : 'font-medium'
									)}
								>
									{level === i && !path[i] ? m.regionChoose(m.regionLevels[i]) : path[i]?.name}
								</span>
							</span>
						</button>
					</li>
				{/each}
			</ol>
			<div class="relative border-t pt-2 pb-2">
				<Search
					class="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
					aria-hidden="true"
				/>
				<Input
					bind:ref={filterInput}
					bind:value={filter}
					class="h-11 pl-9"
					placeholder={m.regionFilter(m.regionLevels[level])}
					aria-label={m.regionFilter(m.regionLevels[level])}
					aria-controls="{id}-options"
				/>
			</div>
			<div
				id="{id}-options"
				class="max-h-72 overflow-y-auto overscroll-contain"
				aria-busy={loading}
			>
				{#if loading}
					<div class="space-y-1 p-1" role="status">
						<span class="sr-only">{m.regionLoading}</span>
						{#each [70, 55, 80, 60, 45] as w (w)}
							<div class="flex h-11 items-center justify-between px-2">
								<Skeleton class="h-4" style="width: {w}%" />
								<Skeleton class="h-4 w-12" />
							</div>
						{/each}
					</div>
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
									class={cn(
										'flex min-h-11 w-full items-center justify-between gap-2 rounded-md px-3 text-left text-sm hover:bg-muted focus-visible:bg-muted focus-visible:outline-none',
										path[level]?.code === r.code &&
											'bg-secondary font-semibold text-secondary-foreground'
									)}
									aria-current={path[level]?.code === r.code ? 'true' : undefined}
									onclick={() => choose(r)}
								>
									<span>{r.name}</span>
									<span class="flex shrink-0 items-center gap-2">
										{#if r.postal_code}
											<span class="text-muted-foreground tabular-nums">{r.postal_code}</span>
										{/if}
										{#if path[level]?.code === r.code}
											<Check class="size-4 text-primary" aria-hidden="true" />
										{/if}
									</span>
								</button>
							</li>
						{/each}
					</ul>
				{/if}
			</div>
		</div>
	{/if}
</div>
