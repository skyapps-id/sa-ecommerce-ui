<script lang="ts">
	import { toRupiah } from '@sa-ecommerce/api';
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import ArrowUpRight from '@lucide/svelte/icons/arrow-up-right';
	import History from '@lucide/svelte/icons/history';
	import Seo from '#lib/components/Seo.svelte';
	import ProductGallery from '#lib/components/product/ProductGallery.svelte';
	import SpecList from '#lib/components/product/SpecList.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { formatDateTime, formatRupiah } from '#lib/format.js';
	import { currentLocale, href, t } from '#lib/i18n/page.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const m = $derived(t().orders);
	const s = $derived(m.snapshot);
	const item = $derived(data.item);
	const live = $derived(item.live);

	/** What the bought variant costs now, against what was paid. */
	const now = $derived.by(() => {
		if (!live) return s.gone;
		if (!live.price) return s.variantGone;
		const diff = toRupiah(live.price) - toRupiah(item.price);
		const price = formatRupiah(live.price);
		if (diff === 0n) return s.samePrice(price);
		const by = formatRupiah((diff < 0n ? -diff : diff).toString());
		return diff > 0n ? s.higher(price, by) : s.lower(price, by);
	});
</script>

<Seo title="{s.title}: {item.name}" noindex />

<div class="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
	<a
		href={href(`/orders/${item.order_no}`)}
		class="-ml-2 inline-flex h-10 items-center gap-2 rounded-md px-2 text-sm font-medium text-muted-foreground hover:text-primary"
	>
		<ArrowLeft class="size-4" aria-hidden="true" />{m.invoice.back}
	</a>

	<!-- This is the past; the way to the present is beside it. -->
	<section
		class="mt-2 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-secondary p-4 sm:p-5"
		aria-labelledby="snapshot-title"
	>
		<div class="flex min-w-0 flex-1 basis-72 items-start gap-3">
			<span
				class="grid size-10 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground"
				aria-hidden="true"
			>
				<History class="size-5" />
			</span>
			<div class="min-w-0 text-sm">
				<h2 id="snapshot-title" class="text-base font-semibold">{s.title}</h2>
				<p class="text-muted-foreground">
					{s.asOf(formatDateTime(item.ordered_at, currentLocale()))}
				</p>
				<p class="mt-1 font-medium">{now}</p>
			</div>
		</div>
		{#if live}
			<Button href={href(`/products/${live.slug}`)} class="w-full sm:w-auto">
				{s.live}<ArrowUpRight aria-hidden="true" />
			</Button>
		{/if}
	</section>

	<div class="mt-6 grid gap-8 md:grid-cols-2 lg:gap-12">
		{#key item.sku}<ProductGallery images={item.images} name={item.name} />{/key}

		<div class="min-w-0">
			{#if item.category}<p class="text-sm text-muted-foreground">{item.category}</p>{/if}
			<h1 class="text-2xl font-bold sm:text-3xl">{item.name}</h1>
			<p class="mt-4 flex flex-wrap items-baseline gap-x-3">
				<span class="text-3xl font-bold text-primary tabular-nums">
					<span class="sr-only">{s.paidPrice}</span>
					{formatRupiah(item.price)}
				</span>
				{#if item.compare_at_price}
					<span class="text-muted-foreground tabular-nums line-through">
						<span class="sr-only">{t().product.beforeDiscount}</span>
						{formatRupiah(item.compare_at_price)}
					</span>
				{/if}
			</p>

			<dl class="mt-6 divide-y border-y text-sm">
				{#each item.options as o (o.name)}
					{@render fact(o.name, o.value)}
				{:else}
					{#if item.variant_label}{@render fact(s.variant, item.variant_label)}{/if}
				{/each}
				{@render fact('SKU', item.sku)}
				{@render fact(s.weight, `${item.weight_gram} g`)}
				{@render fact(t().product.quantity, String(item.quantity))}
				{@render fact(m.itemSubtotal, formatRupiah(item.line_total))}
			</dl>

			{#if item.description}
				<section class="mt-8">
					<h2 class="text-lg font-semibold">{t().product.description}</h2>
					<p class="mt-2 wrap-break-word whitespace-pre-line text-muted-foreground">
						{item.description}
					</p>
				</section>
			{:else if !item.is_complete}
				<p class="mt-6 text-sm text-muted-foreground">{s.incomplete}</p>
			{/if}
		</div>
	</div>
	{#if item.specs.length}<SpecList specs={item.specs} class="mt-10" />{/if}
</div>

{#snippet fact(label: string, value: string)}
	<div class="flex justify-between gap-4 py-2.5">
		<dt class="text-muted-foreground">{label}</dt>
		<dd class="min-w-0 text-right font-medium wrap-break-word tabular-nums">{value}</dd>
	</div>
{/snippet}
