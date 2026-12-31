<script lang="ts">
	import CheckIcon from '@lucide/svelte/icons/check';
	import ChevronDownIcon from '@lucide/svelte/icons/chevron-down';
	import SearchIcon from '@lucide/svelte/icons/search';
	import type { LedgerAccount } from '@sa-ecommerce/api';
	import { Popover } from 'bits-ui';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { accountName, byClass, findAccounts } from '#lib/ledger.js';
	import { nativeSelect } from '#lib/stock.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';

	interface Props {
		id: string;
		value: string;
		accounts: LedgerAccount[];
		invalid?: boolean;
		disabled?: boolean;
		/** Names the select when no label points at it. */
		label?: string;
		onchange?: (id: string) => void;
		class?: string;
	}

	let {
		id,
		value = $bindable(),
		accounts,
		invalid = false,
		disabled = false,
		label,
		onchange,
		class: className
	}: Props = $props();
	const ma = $derived(t().accounting);

	let open = $state(false);
	let search = $state('');
	let active = $state(0);
	let list = $state<HTMLElement | null>(null);

	const chosen = $derived(accounts.find((a) => a.id === value));
	const groups = $derived(byClass(findAccounts(accounts, search)));
	/** The results in the order they are shown. */
	const results = $derived(groups.flatMap((g) => g.accounts));

	/** Opens with the chosen account in view, or with the first key already typed. */
	function show(q = '') {
		search = q;
		active = q ? 0 : Math.max(0, results.indexOf(chosen as LedgerAccount));
		open = true;
	}

	function pick(a: LedgerAccount) {
		open = false;
		if (a.id === value) return;
		value = a.id;
		onchange?.(a.id);
	}

	$effect(() => {
		if (!open || !list) return;
		const row = list.querySelector(`[data-index="${active}"]`);
		// The list has its height only once the popover is placed.
		const frame = requestAnimationFrame(() => row?.scrollIntoView({ block: 'nearest' }));
		return () => cancelAnimationFrame(frame);
	});

	function triggerKey(e: KeyboardEvent) {
		if (e.ctrlKey || e.metaKey || e.altKey) return;
		const typed = e.key.length === 1 && e.key !== ' ';
		if (!typed && e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
		e.preventDefault();
		show(typed ? e.key : '');
	}

	function searchKey(e: KeyboardEvent) {
		if (e.key === 'Enter') {
			// Enter would send the form.
			e.preventDefault();
			if (results[active]) pick(results[active]);
		} else if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && results.length) {
			e.preventDefault();
			active = (active + (e.key === 'ArrowDown' ? 1 : -1) + results.length) % results.length;
		}
	}
</script>

<Popover.Root bind:open={() => open, (on) => (on ? show() : (open = false))}>
	<Popover.Trigger
		{id}
		{disabled}
		aria-label={label}
		aria-haspopup="listbox"
		aria-invalid={invalid}
		onkeydown={triggerKey}
		class={cn(
			nativeSelect,
			'flex w-full min-w-0 items-center justify-between gap-2 pr-2.5 text-left',
			className
		)}
	>
		<span class={cn('truncate', !chosen && 'text-muted-foreground')}>
			{chosen ? `${chosen.code} · ${accountName(chosen, locale.current)}` : ma.chooseAccount}
		</span>
		<ChevronDownIcon class="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
	</Popover.Trigger>
	<Popover.Portal>
		<Popover.Content
			align="start"
			sideOffset={4}
			collisionPadding={8}
			class="z-50 flex max-h-[min(24rem,var(--bits-popover-content-available-height))] w-(--bits-popover-anchor-width) max-w-[calc(100vw-1rem)] min-w-72 flex-col overflow-hidden rounded-md bg-popover text-popover-foreground shadow-md ring-1 ring-foreground/10 outline-none"
		>
			<div class="relative shrink-0 border-b p-1.5">
				<SearchIcon
					class="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground"
					aria-hidden="true"
				/>
				<Input
					bind:value={search}
					oninput={() => (active = 0)}
					onkeydown={searchKey}
					placeholder={ma.chart.search}
					autocomplete="off"
					role="combobox"
					aria-label={ma.chart.search}
					aria-expanded="true"
					aria-controls="{id}-list"
					aria-autocomplete="list"
					aria-activedescendant={results[active] ? `${id}-${active}` : undefined}
					class="pl-8"
				/>
			</div>
			<div
				bind:this={list}
				id="{id}-list"
				role="listbox"
				aria-label={ma.chooseAccount}
				class="min-h-0 flex-1 scroll-py-1 overflow-y-auto p-1"
			>
				{#each groups as g (g.key)}
					<div role="group" aria-labelledby="{id}-{g.key}">
						<div id="{id}-{g.key}" class="px-2 pt-2 pb-1 text-xs font-medium text-muted-foreground">
							{ma.classes[g.key]}
						</div>
						{#each g.accounts as a (a.id)}
							{@render option(a, results.indexOf(a))}
						{/each}
					</div>
				{:else}
					<p class="px-2 py-6 text-center text-sm text-muted-foreground">{ma.noAccountMatch}</p>
				{/each}
			</div>
		</Popover.Content>
	</Popover.Portal>
</Popover.Root>

{#snippet option(a: LedgerAccount, i: number)}
	<button
		type="button"
		tabindex="-1"
		id="{id}-{i}"
		data-index={i}
		role="option"
		aria-selected={a.id === value}
		class={cn(
			'flex w-full cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-left text-sm max-sm:py-2.5',
			i === active ? 'bg-accent text-accent-foreground' : 'hover:bg-accent/60'
		)}
		onmousedown={(e) => e.preventDefault()}
		onclick={() => pick(a)}
	>
		<span class="w-14 shrink-0 font-mono text-xs text-muted-foreground">{a.code}</span>
		<span class="min-w-0 flex-1">{accountName(a, locale.current)}</span>
		<CheckIcon
			class={cn('size-4 shrink-0 text-primary', a.id !== value && 'invisible')}
			aria-hidden="true"
		/>
	</button>
{/snippet}
