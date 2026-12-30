<script lang="ts">
	import type { PublicPromotion } from '@sa-ecommerce/api';
	import BadgePercentIcon from '@lucide/svelte/icons/badge-percent';
	import GiftIcon from '@lucide/svelte/icons/gift';
	import TicketIcon from '@lucide/svelte/icons/ticket';
	import TruckIcon from '@lucide/svelte/icons/truck';

	let { reward, class: cls = 'size-5' }: { reward: PublicPromotion['reward']; class?: string } =
		$props();
	const ICONS = {
		percentage: BadgePercentIcon,
		fixed_amount: TicketIcon,
		buy_x_get_y: GiftIcon,
		free_shipping: TruckIcon
	};
	const Icon = $derived(ICONS[reward]);
</script>

<Icon class={cls} aria-hidden="true" />
