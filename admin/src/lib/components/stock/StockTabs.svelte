<script lang="ts">
	import { page } from '$app/state';
	import { t } from '#lib/i18n/locale.svelte.js';
	import { cn } from '#lib/utils.js';

	const mi = $derived(t().inventory);
	const tabs = $derived(
		[
			{ href: '/stock', label: mi.listTab },
			{ href: '/stock/movements', label: mi.ledgerTab }
		].map((tab) => ({ ...tab, current: page.url.pathname === tab.href }))
	);
</script>

<nav aria-label={mi.tabs} class="border-b">
	<ul class="-mb-px flex gap-4">
		{#each tabs as tab (tab.href)}
			<li>
				<a
					href={tab.href}
					aria-current={tab.current ? 'page' : undefined}
					class={cn(
						'inline-flex h-10 items-center border-b-2 px-1 text-sm font-medium transition-colors',
						tab.current
							? 'border-primary text-foreground'
							: 'border-transparent text-muted-foreground hover:text-foreground'
					)}
				>
					{tab.label}
				</a>
			</li>
		{/each}
	</ul>
</nav>
