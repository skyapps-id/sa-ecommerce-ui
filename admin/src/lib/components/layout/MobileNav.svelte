<script lang="ts">
	import MenuIcon from '@lucide/svelte/icons/menu';
	import { page } from '$app/state';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import { buttonVariants } from '#lib/components/ui/button/index.js';
	import { isActive, navGroups } from '#lib/nav.js';
	import { t } from '#lib/i18n/locale.svelte.js';

	const m = $derived(t());
</script>

<!-- Below lg the sidebar is hidden; this menu carries the same items. -->
<DropdownMenu.Root>
	<DropdownMenu.Trigger
		class={buttonVariants({ variant: 'ghost', size: 'icon' })}
		aria-label={m.layout.openMenu}
	>
		<MenuIcon aria-hidden="true" />
	</DropdownMenu.Trigger>
	<DropdownMenu.Content align="start" class="w-56">
		{#each navGroups as group, i (group.items[0].href)}
			{#if i > 0}<DropdownMenu.Separator />{/if}
			<DropdownMenu.Group>
				{#if group.label}<DropdownMenu.Label>{m.nav[group.label]}</DropdownMenu.Label>{/if}
				{#each group.items as item (item.href)}
					{#if item.soon}
						<DropdownMenu.Item disabled>
							<item.icon aria-hidden="true" />
							{m.nav[item.label]}
							<span class="ml-auto text-xs">{m.common.soon}</span>
						</DropdownMenu.Item>
					{:else}
						<DropdownMenu.Item>
							{#snippet child({ props })}
								<a
									href={item.href}
									aria-current={isActive(page.url.pathname, item.href) ? 'page' : undefined}
									{...props}
								>
									<item.icon aria-hidden="true" />
									{m.nav[item.label]}
								</a>
							{/snippet}
						</DropdownMenu.Item>
					{/if}
				{/each}
			</DropdownMenu.Group>
		{/each}
	</DropdownMenu.Content>
</DropdownMenu.Root>
