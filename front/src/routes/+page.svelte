<script lang="ts">
	import PackageIcon from '@lucide/svelte/icons/package';
	import ShieldCheckIcon from '@lucide/svelte/icons/shield-check';
	import TruckIcon from '@lucide/svelte/icons/truck';
	import RotateCcwIcon from '@lucide/svelte/icons/rotate-ccw';
	import { PUBLIC_SITE_URL } from '$app/env/public';
	import Seo from '#lib/components/Seo.svelte';
	import ProductGrid from '#lib/components/product/ProductGrid.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { SITE } from '#lib/config.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const benefits = [
		{ icon: TruckIcon, title: 'Gratis ongkir', text: 'Untuk belanja di atas Rp 100.000' },
		{ icon: ShieldCheckIcon, title: 'Pembayaran aman', text: 'Transfer bank, e-wallet, dan QRIS' },
		{ icon: RotateCcwIcon, title: 'Bisa dikembalikan', text: '7 hari setelah barang diterima' }
	];
</script>

<Seo
	jsonLd={[
		{
			'@type': 'WebSite',
			name: SITE.name,
			url: PUBLIC_SITE_URL,
			potentialAction: {
				'@type': 'SearchAction',
				target: `${PUBLIC_SITE_URL}/search?q={search_term_string}`,
				'query-input': 'required name=search_term_string'
			}
		},
		{ '@type': 'Organization', name: SITE.name, url: PUBLIC_SITE_URL }
	]}
/>

<section class="bg-secondary">
	<div
		class="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-2 md:items-center md:py-20"
	>
		<div>
			<p class="text-sm font-semibold text-promo">Promo akhir tahun</p>
			<h1 class="mt-2 text-4xl font-bold text-secondary-foreground sm:text-5xl">
				{SITE.tagline}
			</h1>
			<p class="mt-4 max-w-prose text-lg text-muted-foreground">{SITE.description}</p>
			<div class="mt-8 flex flex-wrap gap-3">
				<Button href="#kategori" size="lg">Mulai belanja</Button>
				<Button href="/promo" size="lg" variant="outline">Lihat promo</Button>
			</div>
		</div>
		<!-- Reserved space for the hero banner image: no layout shift once it lands. -->
		<div
			class="hidden aspect-4/3 items-center justify-center rounded-2xl bg-background/60 md:flex"
			aria-hidden="true"
		>
			<PackageIcon class="size-24 text-primary/40" />
		</div>
	</div>
</section>

<section aria-label="Keunggulan" class="border-b">
	<ul class="mx-auto grid max-w-7xl gap-4 px-4 py-6 sm:grid-cols-3 sm:px-6">
		{#each benefits as b (b.title)}
			<li class="flex items-center gap-3">
				<span class="flex size-11 shrink-0 items-center justify-center rounded-full bg-secondary">
					<b.icon class="size-5 text-primary" aria-hidden="true" />
				</span>
				<span>
					<span class="block font-semibold">{b.title}</span>
					<span class="block text-sm text-muted-foreground">{b.text}</span>
				</span>
			</li>
		{/each}
	</ul>
</section>

<section id="kategori" class="mx-auto max-w-7xl scroll-mt-20 px-4 py-12 sm:px-6">
	<h2 class="text-2xl font-bold">Belanja per kategori</h2>

	{#if data.apiDown}
		<p class="mt-4 rounded-lg border border-dashed p-6 text-muted-foreground" role="status">
			Kategori belum bisa dimuat. Coba muat ulang halaman sebentar lagi.
		</p>
	{:else if data.categories.length === 0}
		<p class="mt-4 rounded-lg border border-dashed p-6 text-muted-foreground">
			Belum ada kategori.
		</p>
	{:else}
		<ul class="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
			{#each data.categories as c (c.id)}
				<li>
					<a
						href="/categories/{c.slug}"
						class="flex min-h-24 flex-col items-center justify-center gap-2 rounded-xl border bg-card p-4 text-center font-medium transition-colors duration-200 hover:border-primary hover:bg-secondary"
					>
						<PackageIcon class="size-6 text-primary" aria-hidden="true" />
						{c.name}
					</a>
				</li>
			{/each}
		</ul>
	{/if}
</section>

{#if !data.apiDown}
	<section class="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
		<div class="flex items-end justify-between gap-3">
			<h2 class="text-2xl font-bold">Produk terbaru</h2>
			<a href="/search" class="text-sm font-semibold text-primary hover:underline">Lihat semua</a>
		</div>
		<div class="mt-6">
			<ProductGrid products={data.products} />
		</div>
	</section>
{/if}
