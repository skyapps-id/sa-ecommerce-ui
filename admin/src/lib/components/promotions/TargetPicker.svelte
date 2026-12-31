<script lang="ts">
	import { createQuery } from '@tanstack/svelte-query';
	import CheckIcon from '@lucide/svelte/icons/check';
	import SearchIcon from '@lucide/svelte/icons/search';
	import XIcon from '@lucide/svelte/icons/x';
	import type { PromotionTarget } from '@sa-ecommerce/api';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { Label } from '@sa-ecommerce/ui/components/ui/label/index.js';
	import { t } from '#lib/i18n/locale.svelte.js';

	type Option = PromotionTarget & { note?: string };
	interface Props {
		id: string;
		label: string;
		placeholder: string;
		value: PromotionTarget[];
		/** What the results are, for the query cache. */
		kind: string;
		find: (q: string) => Promise<Option[]>;
		error?: string;
		disabled?: boolean;
	}

	let {
		id,
		label,
		placeholder,
		value = $bindable(),
		kind,
		find,
		error,
		disabled = false
	}: Props = $props();
	const mp = $derived(t().promotions);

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
		queryKey: ['promotions', 'targets', kind, search],
		queryFn: () => find(search),
		enabled: open
	}));
	const results = $derived(resultsQ.data ?? []);
	const picked = $derived(new Set(value.map((v) => v.id)));
	$effect(() => {
		void results;
		active = 0;
	});

	// The list stays open: several are picked one after another.
	function toggle(o: Option) {
		value = picked.has(o.id)
			? value.filter((v) => v.id !== o.id)
			: [...value, { id: o.id, name: o.name }];
	}

	let list = $state<HTMLUListElement>();
	function keydown(e: KeyboardEvent) {
		// Enter would send the form.
		if (e.key === 'Enter') e.preventDefault();
		if (e.key === 'Escape') open = false;
		if (e.key === 'ArrowDown' && !open) {
			e.preventDefault();
			open = true;
			return;
		}
		if (!open || !results.length) return;
		if (e.key === 'Enter') toggle(results[active]);
		else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
			e.preventDefault();
			active = (active + (e.key === 'ArrowDown' ? 1 : -1) + results.length) % results.length;
			list?.children[active]?.scrollIntoView({ block: 'nearest' });
		}
	}
</script>

<div class="space-y-1.5">
	<Label for={id}>{label}</Label>
	<div class="relative">
		<SearchIcon
			class="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
			aria-hidden="true"
		/>
		<Input
			{id}
			type="search"
			bind:value={input}
			{disabled}
			{placeholder}
			autocomplete="off"
			role="combobox"
			aria-expanded={open}
			aria-controls="{id}-list"
			aria-autocomplete="list"
			aria-activedescendant={open && results[active] ? `${id}-${active}` : undefined}
			aria-invalid={error ? 'true' : undefined}
			aria-describedby={error ? `${id}-error` : undefined}
			class="pl-8"
			onfocus={() => (open = true)}
			onclick={() => (open = true)}
			oninput={() => (open = true)}
			onblur={() =>
				setTimeout(() => {
					open = false;
					input = '';
				}, 150)}
			onkeydown={keydown}
		/>
		{#if open}
			<ul
				bind:this={list}
				id="{id}-list"
				role="listbox"
				aria-label={label}
				aria-multiselectable="true"
				class="absolute z-20 mt-1 max-h-72 w-full overflow-y-auto rounded-md border bg-popover p-1 shadow-md"
			>
				{#each results as o, i (o.id)}
					<li id="{id}-{i}" role="option" aria-selected={picked.has(o.id)}>
						<button
							type="button"
							tabindex="-1"
							class="flex w-full cursor-pointer items-center gap-2 rounded-sm px-2 py-2 text-left text-sm {i ===
							active
								? 'bg-accent text-accent-foreground'
								: 'hover:bg-accent/60'}"
							onmousedown={(e) => e.preventDefault()}
							onclick={() => toggle(o)}
						>
							<CheckIcon
								class="size-4 shrink-0 text-primary {picked.has(o.id) ? '' : 'invisible'}"
								aria-hidden="true"
							/>
							<span class="min-w-0 flex-1 truncate">{o.name}</span>
							{#if o.note}
								<span class="max-w-1/2 shrink-0 truncate text-xs text-muted-foreground">
									{o.note}
								</span>
							{/if}
						</button>
					</li>
				{:else}
					<li class="px-2 py-3 text-center text-sm text-muted-foreground">
						{resultsQ.isFetching ? mp.searching : mp.pickerEmpty}
					</li>
				{/each}
			</ul>
		{/if}
	</div>
	{#if error}<p id="{id}-error" class="text-xs text-destructive">{error}</p>{/if}
	{#if value.length}
		<ul class="flex max-h-40 flex-wrap gap-1.5 overflow-y-auto pt-0.5">
			{#each value as v (v.id)}
				<li
					class="inline-flex max-w-full items-center gap-1 rounded-md bg-secondary py-1 pr-1 pl-2 text-xs text-secondary-foreground"
				>
					<span class="truncate">{v.name || v.id}</span>
					{#if !disabled}
						<button
							type="button"
							class="relative grid size-5 shrink-0 cursor-pointer place-items-center rounded transition-colors after:absolute after:-inset-1.5 hover:bg-foreground/10"
							aria-label={mp.removeTarget(v.name)}
							onclick={() => (value = value.filter((x) => x.id !== v.id))}
						>
							<XIcon class="size-3.5" aria-hidden="true" />
						</button>
					{/if}
				</li>
			{/each}
		</ul>
	{/if}
</div>
