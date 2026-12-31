<script lang="ts">
	import { untrack } from 'svelte';
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import { page } from '$app/state';
	import {
		activeGroup,
		homeLink,
		isActive,
		navGroups,
		reportsLink,
		settingsLink,
		type NavLink
	} from '#lib/nav.js';
	import { visibleGroups } from '#lib/access.js';
	import { canOpen, session } from '#lib/session.svelte.js';
	import { sidebar } from '#lib/sidebar.svelte.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';
	import { t } from '#lib/i18n/locale.svelte.js';

	const m = $derived(t());
	const uid = $props.id();
	const path = $derived(page.url.pathname);
	const current = $derived(activeGroup(path));
	const groups = $derived(visibleGroups(session.admin, navGroups));

	// Arriving on a page opens its group; closing it afterwards is respected.
	$effect(() => {
		const label = current;
		if (label) untrack(() => sidebar.open(label));
	});

	const row =
		'flex h-10 w-full items-center gap-3 rounded-lg px-3 font-medium transition-colors duration-150 focus-visible:-outline-offset-2 lg:h-9';
	const idle = 'text-muted-foreground hover:bg-muted hover:text-foreground';
	const active = 'bg-sidebar-accent text-sidebar-accent-foreground';
</script>

{#snippet navLink(link: NavLink)}
	<a
		href={link.href}
		aria-current={isActive(path, link.href) ? 'page' : undefined}
		class={cn(row, isActive(path, link.href) ? active : idle)}
	>
		<link.icon
			class={cn('size-4.5 shrink-0', isActive(path, link.href) && 'text-primary')}
			aria-hidden="true"
		/>
		<span class="truncate">{m.nav[link.label]}</span>
	</a>
{/snippet}

<nav aria-label={m.layout.mainMenu} class="flex min-h-0 flex-1 flex-col">
	<div class="min-h-0 flex-1 scrollbar-thin space-y-1 overflow-y-auto overscroll-contain p-3">
		{@render navLink(homeLink)}
		{#each groups as group (group.label)}
			<div>
				<button
					type="button"
					aria-expanded={sidebar.isOpen(group.label)}
					aria-controls="{uid}-{group.label}"
					onclick={() => sidebar.toggle(group.label)}
					class={cn(
						'mt-3 flex h-9 w-full items-center rounded-lg px-3 text-xs font-semibold tracking-wider text-muted-foreground uppercase transition-colors duration-150 hover:text-foreground lg:h-7',
						group.label === current && 'text-foreground'
					)}
				>
					{m.nav[group.label]}
					<ChevronRightIcon
						class={cn(
							'ml-auto size-4 shrink-0 text-muted-foreground transition-transform duration-200',
							sidebar.isOpen(group.label) && 'rotate-90'
						)}
						aria-hidden="true"
					/>
				</button>
				<div
					id="{uid}-{group.label}"
					inert={!sidebar.isOpen(group.label)}
					class={cn(
						'grid transition-[grid-template-rows] duration-200 ease-out',
						sidebar.isOpen(group.label) ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
					)}
				>
					<div class="overflow-hidden">
						<ul class="mt-1 ml-4 space-y-0.5 border-l border-sidebar-border pl-2">
							{#each group.items as item (item.href)}
								<li>
									{#if item.soon}
										<span
											class={cn(row, 'cursor-not-allowed text-muted-foreground/80')}
											aria-disabled="true"
										>
											<item.icon class="size-4.5 shrink-0" aria-hidden="true" />
											<span class="truncate">{m.nav[item.label]}</span>
											<span
												class="ml-auto rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium"
											>
												{m.common.soon}
											</span>
										</span>
									{:else}
										{@render navLink(item)}
									{/if}
								</li>
							{/each}
						</ul>
					</div>
				</div>
			</div>
		{/each}
		{#if canOpen(reportsLink.href)}
			<div class="pt-3">{@render navLink(reportsLink)}</div>
		{/if}
	</div>
	{#if canOpen(settingsLink.href)}
		<div class="shrink-0 space-y-1 border-t border-sidebar-border p-3">
			{@render navLink(settingsLink)}
		</div>
	{/if}
</nav>
