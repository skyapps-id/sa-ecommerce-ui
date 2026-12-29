<script lang="ts">
	import StoreIcon from '@lucide/svelte/icons/store';
	import { page } from '$app/state';
	import { brand } from '#lib/brand.svelte.js';
	import { cn } from '#lib/utils.js';
	import { isActive, navGroups } from '#lib/nav.js';
	import { t } from '#lib/i18n/locale.svelte.js';

	const m = $derived(t());
</script>

<aside
	class="sticky top-0 hidden h-svh w-60 shrink-0 flex-col overflow-y-auto border-r border-sidebar-border bg-sidebar text-sidebar-foreground lg:flex"
>
	<div class="flex h-16 items-center px-4">
		<a href="/" class="flex items-center gap-2.5 font-semibold">
			{#if brand.icon}
				<img src={brand.icon} alt="" class="size-8 shrink-0 rounded-lg object-contain" />
			{:else}
				<span
					class="grid size-8 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground shadow-sm"
					aria-hidden="true"
				>
					<StoreIcon class="size-4" />
				</span>
			{/if}
			<span class="leading-tight">
				{#if brand.name}<span class="line-clamp-1 break-all">{brand.name}</span>{/if}
				<span class="block text-xs font-medium text-muted-foreground">Admin</span>
			</span>
		</a>
	</div>
	<nav aria-label={m.layout.mainMenu} class="flex-1 space-y-6 px-3 pt-2 pb-4">
		{#each navGroups as group (group.items[0].href)}
			<div>
				{#if group.label}
					<p
						class="px-3 pb-1.5 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase"
					>
						{m.nav[group.label]}
					</p>
				{/if}
				<ul class="space-y-0.5">
					{#each group.items as item (item.href)}
						<li>
							{#if item.soon}
								<span
									class="flex h-9 cursor-not-allowed items-center gap-3 rounded-lg px-3 text-muted-foreground/80"
									aria-disabled="true"
								>
									<item.icon class="size-4" aria-hidden="true" />
									{m.nav[item.label]}
									<span class="ml-auto rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium">
										{m.common.soon}
									</span>
								</span>
							{:else}
								<a
									href={item.href}
									aria-current={isActive(page.url.pathname, item.href) ? 'page' : undefined}
									class={cn(
										'relative flex h-9 items-center gap-3 rounded-lg px-3 font-medium text-muted-foreground transition-colors duration-150 hover:bg-muted hover:text-foreground',
										isActive(page.url.pathname, item.href) &&
											'bg-sidebar-accent text-sidebar-accent-foreground before:absolute before:inset-y-2 before:-left-3 before:w-1 before:rounded-r-full before:bg-primary hover:bg-sidebar-accent hover:text-sidebar-accent-foreground'
									)}
								>
									<item.icon class="size-4" aria-hidden="true" />
									{m.nav[item.label]}
								</a>
							{/if}
						</li>
					{/each}
				</ul>
			</div>
		{/each}
	</nav>
</aside>
