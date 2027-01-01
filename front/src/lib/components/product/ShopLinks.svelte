<script lang="ts">
	import { shopName, type ShopCode, type ShopLink } from '@sa-ecommerce/api';
	import InfoIcon from '@lucide/svelte/icons/info';
	import MessageCircleIcon from '@lucide/svelte/icons/message-circle';
	import ShieldCheckIcon from '@lucide/svelte/icons/shield-check';
	import ShoppingBagIcon from '@lucide/svelte/icons/shopping-bag';
	import { Button } from '#lib/components/ui/button/index.js';
	import { store, t } from '#lib/i18n/page.js';
	import { whatsappUrl } from '#lib/store.js';

	interface Props {
		links: ShopLink[];
		/** For the message that opens WhatsApp. */
		product: string;
		/** The website takes no orders for it: these are the only way to buy. */
		only: boolean;
	}

	/** Each shop's own colour, dark enough for white text (4.5:1). */
	const BRAND: Record<ShopCode, string> = {
		shopee: 'bg-[#d0330f] text-white hover:bg-[#b32b0c]'
	};

	let { links, product, only }: Props = $props();

	const m = $derived(t().product.shops);
	const s = $derived(store());
	const names = $derived(links.map((l) => shopName(l.shop)).join(', '));
	const whatsapp = $derived(
		only && s.whatsapp
			? `${whatsappUrl(s.whatsapp)}?text=${encodeURIComponent(m.ask(product))}`
			: ''
	);
</script>

{#if only}
	<section class="mt-8" aria-label={m.label}>
		{#if links.length || whatsapp}
			<!-- On phones the buttons stay at the bottom of the screen, like the cart's. -->
			<div
				class="flex gap-3 max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:z-30 max-md:border-t max-md:bg-background/95 max-md:px-4 max-md:pt-3 max-md:pb-[max(0.75rem,env(safe-area-inset-bottom))] max-md:backdrop-blur"
			>
				{#each links as l (l.shop)}
					<Button
						href={l.url}
						target="_blank"
						rel="noopener nofollow"
						size="lg"
						class="min-w-0 flex-1 rounded-xl font-semibold shadow-xs md:h-13 {BRAND[l.shop]}"
					>
						<ShoppingBagIcon class="size-5" aria-hidden="true" />
						{m.buyAt(shopName(l.shop))}
						<span class="sr-only">{m.newTab}</span>
					</Button>
				{/each}
				{#if whatsapp}
					<Button
						href={whatsapp}
						target="_blank"
						rel="noopener"
						size="lg"
						variant="outline"
						class="rounded-xl md:h-13 {links.length ? 'max-sm:px-4' : 'flex-1'}"
					>
						<MessageCircleIcon class="size-5" aria-hidden="true" />
						<span class={links.length ? 'max-sm:sr-only' : ''}>{m.whatsapp}</span>
						<span class="sr-only">{m.newTab}</span>
					</Button>
				{/if}
			</div>
		{/if}
		{#if links.length}
			<ul class="space-y-2.5 text-sm text-muted-foreground md:mt-5">
				<li class="flex items-start gap-2.5">
					<ShieldCheckIcon class="mt-0.5 size-4 shrink-0" aria-hidden="true" />{m.handled(names)}
				</li>
				<li class="flex items-start gap-2.5">
					<InfoIcon class="mt-0.5 size-4 shrink-0" aria-hidden="true" />{m.priceNote(names)}
				</li>
			</ul>
		{:else if !whatsapp}
			<p class="flex items-center gap-2.5 text-sm text-muted-foreground">
				<InfoIcon class="size-4 shrink-0" aria-hidden="true" />{m.none}
			</p>
		{/if}
	</section>
{:else if links.length}
	<!-- One more line of the cart's own card. -->
	<p class="mt-2 flex items-start gap-1.5 text-sm text-muted-foreground">
		<ShoppingBagIcon class="mt-0.5 size-4 shrink-0" aria-hidden="true" />
		<span>
			{m.also}
			{#each links as l, i (l.shop)}{i ? ', ' : ''}<a
					href={l.url}
					target="_blank"
					rel="noopener nofollow"
					class="font-semibold text-foreground underline underline-offset-4 hover:text-primary"
				>
					{shopName(l.shop)}<span class="sr-only"> {m.newTab}</span>
				</a>{/each}
		</span>
	</p>
{/if}
