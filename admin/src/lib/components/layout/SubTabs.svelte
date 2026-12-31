<script lang="ts">
	import { page } from '$app/state';
	import { cn } from '@sa-ecommerce/ui/utils.js';

	interface Props {
		label: string;
		/** current: for tabs that differ in more than the path. */
		tabs: { href: string; label: string; current?: boolean }[];
	}

	let { label, tabs }: Props = $props();
	// On a phone the open tab may start out of sight.
	const reveal = (current: boolean) => (el: HTMLElement) => {
		if (current) el.scrollIntoView({ block: 'nearest', inline: 'center' });
	};
	const items = $derived(
		tabs.map((t) => ({ ...t, current: t.current ?? page.url.pathname === t.href }))
	);
</script>

<nav aria-label={label} class="border-b">
	<ul class="-mb-px flex gap-4 overflow-x-auto">
		{#each items as tab (tab.href)}
			<li>
				<a
					{@attach reveal(tab.current)}
					href={tab.href}
					aria-current={tab.current ? 'page' : undefined}
					class={cn(
						'inline-flex h-10 items-center border-b-2 px-1 text-sm font-medium whitespace-nowrap transition-colors',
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
