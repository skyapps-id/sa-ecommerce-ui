<script lang="ts">
	import MapPinnedIcon from '@lucide/svelte/icons/map-pinned';
	import MessageCircleIcon from '@lucide/svelte/icons/message-circle';
	import PhoneIcon from '@lucide/svelte/icons/phone';
	import type { TripStop } from '@sa-ecommerce/api';
	import { brand } from '@sa-ecommerce/ui/brand.svelte.js';
	import { directionsLink, whatsappLink } from '@sa-ecommerce/ui/delivery.js';
	import { t } from '@sa-ecommerce/ui/i18n/locale.svelte.js';

	/** Ways to reach one stop: by phone, by message, by road. */
	let { stop }: { stop: TripStop } = $props();
	const mv = $derived(t().delivery.drive);
	const o = $derived(stop.order);
	const a = $derived(o.address);
	const phone = $derived(a?.phone || o.phone);
	const links = $derived([
		{ href: `tel:${phone}`, Icon: PhoneIcon, label: mv.call, out: false },
		{
			href: whatsappLink(phone, mv.contact(a?.recipient_name ?? '', brand.name, o.order_no)),
			Icon: MessageCircleIcon,
			label: mv.whatsapp,
			out: true
		},
		...(a ? [{ href: directionsLink(a), Icon: MapPinnedIcon, label: mv.navigate, out: true }] : [])
	]);
</script>

<div class="flex gap-2">
	{#each links as x (x.label)}
		<a
			href={x.href}
			target={x.out ? '_blank' : undefined}
			rel={x.out ? 'noopener' : undefined}
			class="flex min-h-16 min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl bg-primary/8 px-1 py-2 text-center text-note font-medium text-primary outline-none hover:bg-primary/15 focus-visible:ring-2 focus-visible:ring-ring active:bg-primary/20"
		>
			<x.Icon class="size-5" aria-hidden="true" />{x.label}
		</a>
	{/each}
</div>
