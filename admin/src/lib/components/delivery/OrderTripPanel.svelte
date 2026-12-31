<script lang="ts">
	import type { OrderTrip } from '@sa-ecommerce/api';
	import { Badge } from '@sa-ecommerce/ui/components/ui/badge/index.js';
	import { stopVariant } from '@sa-ecommerce/ui/delivery.js';
	import { t } from '#lib/i18n/locale.svelte.js';
	import { may } from '#lib/session.svelte.js';

	let { trip }: { trip: OrderTrip } = $props();
	const md = $derived(t().delivery);
</script>

<div class="space-y-1.5 border-t pt-3">
	<div class="flex items-center justify-between gap-3">
		<p class="min-w-0 truncate font-medium">{trip.driver_name}</p>
		<Badge variant={stopVariant(trip.stop_status)}>{md.stopStatus[trip.stop_status]}</Badge>
	</div>
	<p class="text-muted-foreground">
		{#if may('delivery.manage', 'delivery.deposit')}
			<a href="/delivery-trips/{trip.id}" class="font-mono text-primary hover:underline">
				{trip.number}
			</a>
		{:else}
			<span class="font-mono">{trip.number}</span>
		{/if}
		· <a href="tel:{trip.driver_phone}" class="hover:underline">{trip.driver_phone}</a>
	</p>
	{#if trip.receiver_name}<p>{md.drive.receivedBy(trip.receiver_name)}</p>{/if}
	{#if trip.fail_reason}
		<p class="text-destructive">
			{md.drive.fail.reasons[trip.fail_reason as keyof typeof md.drive.fail.reasons] ??
				trip.fail_reason}
		</p>
	{/if}
	{#if trip.note}<p class="wrap-break-word text-muted-foreground">{trip.note}</p>{/if}
	{#if trip.photo_url}
		<a
			href={trip.photo_url}
			target="_blank"
			rel="noopener"
			class="block w-fit"
			aria-label={md.drive.photo}
		>
			<img src={trip.photo_url} alt="" loading="lazy" class="h-28 rounded-md border object-cover" />
		</a>
	{/if}
</div>
