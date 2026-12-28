<script lang="ts">
	import FolderTreeIcon from '@lucide/svelte/icons/folder-tree';
	import PackageIcon from '@lucide/svelte/icons/package';
	import ShoppingBagIcon from '@lucide/svelte/icons/shopping-bag';
	import WalletIcon from '@lucide/svelte/icons/wallet';
	import * as Card from '#lib/components/ui/card/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import { t } from '#lib/i18n/locale.svelte.js';

	const m = $derived(t());
	// Metrics stay empty until the order and product modules exist: no made-up numbers.
	const metrics = $derived([
		{ label: m.dashboard.salesToday, icon: WalletIcon },
		{ label: m.dashboard.newOrders, icon: ShoppingBagIcon },
		{ label: m.dashboard.activeProducts, icon: PackageIcon }
	]);
</script>

<PageHeader title={m.nav.dashboard} description={m.dashboard.description} />

<div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
	{#each metrics as metric (metric.label)}
		<Card.Root>
			<Card.Header class="flex flex-row items-center justify-between">
				<Card.Description>{metric.label}</Card.Description>
				<metric.icon class="size-4 text-muted-foreground" aria-hidden="true" />
			</Card.Header>
			<Card.Content>
				<p class="font-mono text-2xl font-semibold text-muted-foreground">-</p>
				<p class="mt-1 text-xs text-muted-foreground">{m.dashboard.availableLater}</p>
			</Card.Content>
		</Card.Root>
	{/each}
</div>

<Card.Root>
	<Card.Header>
		<Card.Title>{m.dashboard.startTitle}</Card.Title>
		<Card.Description>{m.dashboard.startText}</Card.Description>
	</Card.Header>
	<Card.Content>
		<Button href="/categories">
			<FolderTreeIcon aria-hidden="true" />
			{m.dashboard.manageCategories}
		</Button>
	</Card.Content>
</Card.Root>
