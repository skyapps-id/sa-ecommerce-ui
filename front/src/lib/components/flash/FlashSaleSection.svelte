<script lang="ts">
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import ImageIcon from '@lucide/svelte/icons/image';
	import ZapIcon from '@lucide/svelte/icons/zap';
	import { onMount } from 'svelte';
	import type { PublicFlashSale } from '@sa-ecommerce/api';
	import Countdown from './Countdown.svelte';
	import { formatHourMinute } from '#lib/countdown.js';
	import { discountPercent, formatRupiah } from '#lib/format.js';
	import { currentLocale, href, t } from '#lib/i18n/page.js';
	import { cn } from '#lib/utils.js';

	interface Props {
		sale: PublicFlashSale;
	}

	let { sale: initial }: Props = $props();

	const m = $derived(t().flash);
	const locale = $derived(currentLocale());

	// Replaced when a countdown ends: the HTML may be cached, the API is not.
	let fresh = $state<{ from: PublicFlashSale; sale: PublicFlashSale | null } | null>(null);
	const sale = $derived(fresh?.from === initial ? fresh.sale : initial);

	// The page HTML may be a few minutes old (shared cache): read the session
	// again so the countdown and sold bars start from now.
	onMount(() => {
		reload();
	});

	async function reload() {
		const from = initial;
		try {
			const res = await fetch(`/api/flash-sale?lang=${locale}`);
			if (res.ok) fresh = { from, sale: (await res.json()) as PublicFlashSale | null };
		} catch {
			// Keep what is shown; the next visit gets fresh data.
		}
	}
</script>

{#if sale && sale.items.length > 0}
	<section aria-labelledby="flash-heading" class="mx-auto max-w-7xl px-4 pb-12 sm:px-6">
		<div class="overflow-hidden rounded-2xl border border-promo/20 bg-card">
			<div
				class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 bg-gradient-to-r from-promo to-promo/80 px-4 py-3 text-promo-foreground sm:px-6"
			>
				<div class="flex flex-wrap items-center gap-x-4 gap-y-2">
					<h2
						id="flash-heading"
						class="flex items-center gap-1.5 text-xl font-extrabold tracking-tight italic sm:text-2xl"
					>
						<ZapIcon class="size-6 fill-current" aria-hidden="true" />
						{m.title}
					</h2>
					<div class="flex items-center gap-2 text-sm">
						{#if sale.live}
							<span>{m.endsIn}</span>
							{#key sale.ends_at}
								<Countdown
									target={sale.ends_at}
									serverTime={sale.server_time}
									label={m.endsInSpoken}
									onend={reload}
									boxClass="bg-background text-foreground"
								/>
							{/key}
						{:else}
							<span>{m.startsAt(formatHourMinute(sale.starts_at, locale))}</span>
							{#key sale.starts_at}
								<Countdown
									target={sale.starts_at}
									serverTime={sale.server_time}
									label={m.startsInSpoken}
									onend={reload}
									boxClass="bg-background text-foreground"
								/>
							{/key}
						{/if}
					</div>
				</div>
				<a
					href={href('/promo')}
					class="inline-flex h-11 items-center gap-0.5 text-sm font-semibold hover:underline"
				>
					{m.seeAllPromo}
					<ChevronRightIcon class="size-4" aria-hidden="true" />
				</a>
			</div>

			<ul
				class="flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto p-4 sm:scroll-px-6 sm:gap-4 sm:p-6 lg:grid lg:grid-cols-6 lg:overflow-visible"
			>
				{#each sale.items as item, i (item.variant_id)}
					<li
						class={cn(
							'w-[40%] shrink-0 snap-start sm:w-[28%] md:w-[22%] lg:w-auto',
							i >= 6 && 'lg:hidden'
						)}
					>
						<article
							class={cn(
								'group relative flex h-full flex-col overflow-hidden rounded-xl border bg-card',
								item.sold_out && 'opacity-70'
							)}
						>
							<div class="relative aspect-square bg-muted">
								{#if item.image_url}
									<img
										src={item.image_url}
										alt=""
										width="300"
										height="300"
										loading="lazy"
										class="size-full object-cover transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
									/>
								{:else}
									<div class="flex size-full items-center justify-center" aria-hidden="true">
										<ImageIcon class="size-10 text-muted-foreground/50" />
									</div>
								{/if}
								<span
									class="absolute top-2 left-2 rounded-md bg-promo px-2 py-0.5 text-xs font-semibold text-promo-foreground"
								>
									-{discountPercent(item.flash_price, item.price)}%
								</span>
								{#if item.sold_out}
									<span
										class="absolute inset-x-0 bottom-0 bg-foreground/80 py-1 text-center text-xs font-medium text-background"
									>
										{m.soldOut}
									</span>
								{/if}
							</div>
							<div class="flex flex-1 flex-col gap-1 p-3">
								<h3 class="line-clamp-2 text-sm font-medium">
									<a
										href={href(`/products/${item.product_slug}`)}
										class="after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:rounded-xl focus-visible:after:ring-2 focus-visible:after:ring-ring"
									>
										{item.product_name}{item.variant_label ? ` · ${item.variant_label}` : ''}
									</a>
								</h3>
								<p class="mt-auto pt-1">
									<span class="block font-bold text-promo">{formatRupiah(item.flash_price)}</span>
									<span class="text-xs text-muted-foreground line-through">
										<span class="sr-only">{t().product.beforeDiscount}</span>
										{formatRupiah(item.price)}
									</span>
								</p>
								{#if sale.live}
									<div class="relative mt-1.5 h-5 overflow-hidden rounded-full bg-promo/15">
										<div
											class="absolute inset-y-0 left-0 rounded-full bg-promo"
											style:width="{item.sold_out ? 100 : Math.max(item.sold_percent, 8)}%"
										></div>
										<span
											class="relative flex h-full items-center justify-center text-[11px] font-semibold text-foreground mix-blend-normal"
										>
											<span class="rounded bg-background/70 px-1.5 leading-4">
												{item.sold_out
													? m.soldOut
													: item.sold_percent >= 80
														? m.almostGone
														: m.soldPercent(item.sold_percent)}
											</span>
										</span>
									</div>
								{:else}
									<p class="mt-1.5 text-xs font-medium text-promo">{m.comingSoon}</p>
								{/if}
							</div>
						</article>
					</li>
				{/each}
			</ul>
		</div>
	</section>
{/if}
