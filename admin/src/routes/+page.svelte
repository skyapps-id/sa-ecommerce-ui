<script lang="ts">
	import FolderTreeIcon from '@lucide/svelte/icons/folder-tree';
	import PackageIcon from '@lucide/svelte/icons/package';
	import ShoppingBagIcon from '@lucide/svelte/icons/shopping-bag';
	import WalletIcon from '@lucide/svelte/icons/wallet';
	import * as Card from '#lib/components/ui/card/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';

	// Metrics stay empty until the order and product modules exist: no made-up numbers.
	const metrics = [
		{ label: 'Penjualan hari ini', icon: WalletIcon },
		{ label: 'Pesanan baru', icon: ShoppingBagIcon },
		{ label: 'Produk aktif', icon: PackageIcon }
	];
</script>

<PageHeader title="Dashboard" description="Ringkasan toko Anda." />

<div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
	{#each metrics as m (m.label)}
		<Card.Root>
			<Card.Header class="flex flex-row items-center justify-between">
				<Card.Description>{m.label}</Card.Description>
				<m.icon class="size-4 text-muted-foreground" aria-hidden="true" />
			</Card.Header>
			<Card.Content>
				<p class="font-mono text-2xl font-semibold text-muted-foreground">-</p>
				<p class="mt-1 text-xs text-muted-foreground">Tersedia setelah modul pesanan dibuat</p>
			</Card.Content>
		</Card.Root>
	{/each}
</div>

<Card.Root>
	<Card.Header>
		<Card.Title>Mulai dari katalog</Card.Title>
		<Card.Description>Susun kategori dulu sebelum menambahkan produk.</Card.Description>
	</Card.Header>
	<Card.Content>
		<Button href="/categories">
			<FolderTreeIcon aria-hidden="true" />
			Kelola kategori
		</Button>
	</Card.Content>
</Card.Root>
