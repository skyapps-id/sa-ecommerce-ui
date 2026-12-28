<script lang="ts">
	import { page } from '$app/state';
	import { cn } from '#lib/utils.js';
	import { isActive, navGroups } from '#lib/nav.js';
	import { t } from '#lib/i18n/locale.svelte.js';

	const m = $derived(t());
</script>

<aside
	class="sticky top-0 hidden h-svh w-60 shrink-0 flex-col overflow-y-auto border-r border-sidebar-border bg-sidebar text-sidebar-foreground lg:flex"
>
	<div class="flex h-14 items-center border-b border-sidebar-border px-4">
		<a href="/" class="text-base font-semibold">
			SA Store <span class="text-muted-foreground">Admin</span>
		</a>
	</div>
	<nav aria-label={m.layout.mainMenu} class="flex-1 space-y-5 p-3">
		{#each navGroups as group (group.label)}
			<div>
				<p class="px-2 pb-1 text-xs font-medium tracking-wide text-muted-foreground uppercase">
					{m.nav[group.label]}
				</p>
				<ul class="space-y-0.5">
					{#each group.items as item (item.href)}
						<li>
							{#if item.soon}
								<span
									class="flex h-9 items-center gap-2 rounded-md px-2 text-muted-foreground"
									aria-disabled="true"
								>
									<item.icon class="size-4" aria-hidden="true" />
									{m.nav[item.label]}
									<span class="ml-auto rounded bg-muted px-1.5 py-0.5 text-[11px]">
										{m.common.soon}
									</span>
								</span>
							{:else}
								<a
									href={item.href}
									aria-current={isActive(page.url.pathname, item.href) ? 'page' : undefined}
									class={cn(
										'flex h-9 items-center gap-2 rounded-md px-2 font-medium transition-colors duration-150 hover:bg-sidebar-accent',
										isActive(page.url.pathname, item.href) &&
											'bg-sidebar-accent text-sidebar-accent-foreground'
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
