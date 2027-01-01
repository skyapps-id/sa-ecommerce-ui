<script lang="ts">
	import SearchIcon from '@lucide/svelte/icons/search';
	import { afterNavigate, goto } from '$app/navigation';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import * as Dialog from '@sa-ecommerce/ui/components/ui/dialog/index.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';
	import { t } from '#lib/i18n/locale.svelte.js';
	import { menuEntries, searchMenu } from '#lib/menu-search.js';
	import { canOpen } from '#lib/session.svelte.js';

	const m = $derived(t());
	const uid = $props.id();
	const mac = /Mac|iPhone|iPad/.test(navigator.platform);

	let open = $state(false);
	let query = $state('');
	let at = $state(0);

	const entries = $derived(menuEntries(m).filter((e) => canOpen(e.href)));
	// Before anything is typed: the menu itself, without each report and setting.
	const results = $derived(
		query.trim()
			? searchMenu(entries, query)
			: entries.filter((e) => !/^\/(reports|settings)\//.test(e.href))
	);

	function show() {
		query = '';
		at = 0;
		open = true;
	}

	afterNavigate(() => {
		open = false;
	});

	function shortcut(e: KeyboardEvent) {
		if (e.key.toLowerCase() !== 'k' || !(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey) return;
		// Not on top of another dialog, where something may be half filled in.
		if (!open && document.querySelector('[role="dialog"], [role="alertdialog"]')) return;
		e.preventDefault();
		if (open) open = false;
		else show();
	}

	function onkeydown(e: KeyboardEvent) {
		if (e.isComposing) return;
		if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
			e.preventDefault();
			const n = results.length;
			if (n) at = (at + (e.key === 'ArrowDown' ? 1 : n - 1)) % n;
			document.getElementById(`${uid}-${at}`)?.scrollIntoView({ block: 'nearest' });
		} else if (e.key === 'Enter') {
			e.preventDefault();
			if (results[at]) void goto(results[at].href);
		}
	}
</script>

<svelte:window onkeydown={shortcut} />

<Button
	variant="ghost"
	onclick={show}
	aria-label={m.menuSearch.label}
	aria-haspopup="dialog"
	aria-keyshortcuts="Control+K Meta+K"
	class="max-lg:size-9 max-lg:px-0"
>
	<SearchIcon aria-hidden="true" />
	<span class="hidden lg:inline">{m.menuSearch.label}</span>
	<kbd
		class="hidden font-sans text-xs font-normal text-muted-foreground lg:inline"
		aria-hidden="true"
	>
		{mac ? '⌘K' : 'Ctrl K'}
	</kbd>
</Button>

<Dialog.Root bind:open>
	<Dialog.Content
		showCloseButton={false}
		class="top-4 flex max-h-[min(30rem,calc(100dvh-2rem))] translate-y-0 flex-col gap-0 overflow-hidden p-0 sm:top-24 sm:max-h-[min(30rem,calc(100dvh-8rem))] sm:max-w-lg"
	>
		<Dialog.Title class="sr-only">{m.menuSearch.label}</Dialog.Title>
		<div class="flex shrink-0 items-center gap-3 border-b px-4">
			<SearchIcon class="size-4.5 shrink-0 text-muted-foreground" aria-hidden="true" />
			<input
				bind:value={query}
				oninput={() => (at = 0)}
				{onkeydown}
				role="combobox"
				aria-label={m.menuSearch.label}
				aria-autocomplete="list"
				aria-expanded="true"
				aria-controls="{uid}-list"
				aria-activedescendant={results.length ? `${uid}-${at}` : undefined}
				placeholder={m.menuSearch.placeholder}
				autocomplete="off"
				spellcheck={false}
				class="h-13 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground"
			/>
			<Dialog.Close
				class="shrink-0 rounded border px-1.5 py-1 text-[11px] leading-none text-muted-foreground hover:text-foreground"
				aria-label={m.menuSearch.close}
			>
				Esc
			</Dialog.Close>
		</div>
		<div class="min-h-0 flex-1 scrollbar-thin overflow-y-auto overscroll-contain p-2">
			<div id="{uid}-list" role="listbox" aria-label={m.menuSearch.results}>
				{#each results as r, i (r.href)}
					<a
						id="{uid}-{i}"
						role="option"
						aria-selected={i === at}
						tabindex="-1"
						href={r.href}
						onpointermove={() => (at = i)}
						class={cn(
							'flex min-h-10 items-center gap-3 rounded-lg px-3 py-2',
							i === at && 'bg-primary/10'
						)}
					>
						<r.icon
							class={cn('size-4.5 shrink-0 text-muted-foreground', i === at && 'text-primary')}
							aria-hidden="true"
						/>
						<span class="min-w-0 flex-1 truncate font-medium">{r.label}</span>
						<span class="shrink-0 text-xs text-muted-foreground">{r.group}</span>
					</a>
				{/each}
			</div>
			{#if !results.length}
				<p role="status" class="px-3 py-10 text-center text-muted-foreground">
					{m.menuSearch.none(query.trim())}
				</p>
			{/if}
		</div>
	</Dialog.Content>
</Dialog.Root>
