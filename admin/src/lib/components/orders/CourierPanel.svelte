<script lang="ts">
	import { createMutation } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import CopyIcon from '@lucide/svelte/icons/copy';
	import ExternalLinkIcon from '@lucide/svelte/icons/external-link';
	import RefreshCwIcon from '@lucide/svelte/icons/refresh-cw';
	import type { AdminOrder, CourierBooking } from '@sa-ecommerce/api';
	import { Badge } from '@sa-ecommerce/ui/components/ui/badge/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { api, errorMessage } from '@sa-ecommerce/ui/api.js';
	import { formatDateTime, formatRupiah } from '@sa-ecommerce/ui/format.js';
	import { bookingVariant } from '#lib/orders.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';

	interface Props {
		order: AdminOrder;
		booking: CourierBooking;
		canRefresh: boolean;
		canCancel: boolean;
		onCancel: () => void;
		onCopy: (text: string) => void;
		onDone: (o: AdminOrder) => void;
	}

	let { order, booking, canRefresh, canCancel, onCancel, onCopy, onDone }: Props = $props();

	const m = $derived(t());
	const mb = $derived(m.orders.booking);

	const hasParcel = $derived(!['failed', 'requested', 'cancelled'].includes(booking.status));

	const refresh = createMutation(() => ({
		mutationFn: () => api.admin.orders.refreshCourier(order.order_no),
		onSuccess: (o) => {
			toast.success(mb.refreshed);
			onDone(o);
		},
		onError: (e) => toast.error(errorMessage(e))
	}));
</script>

<section class="space-y-2 rounded-lg border p-3" aria-label={mb.title}>
	<div class="flex items-center justify-between gap-2">
		<p class="font-medium">{mb.title}</p>
		<Badge variant={bookingVariant(booking.status)}>{mb.status[booking.status]}</Badge>
	</div>
	{#if booking.status === 'requested'}
		<p class="text-muted-foreground">{mb.requestedHelp}</p>
	{:else if booking.error}
		<p class="wrap-break-word text-muted-foreground">{booking.error}</p>
	{/if}
	{#if hasParcel}
		<dl class="space-y-1.5">
			{#if booking.tracking_no !== order.shipment?.tracking_no}
				<div class="flex items-center justify-between gap-4">
					<dt class="text-muted-foreground">{m.orders.trackingNo}</dt>
					<dd class="flex min-w-0 items-center gap-1">
						{#if booking.tracking_no}
							<span class="font-mono break-all">{booking.tracking_no}</span>
							<Button
								variant="ghost"
								size="icon-sm"
								aria-label={m.orders.copy}
								onclick={() => onCopy(booking.tracking_no)}
							>
								<CopyIcon aria-hidden="true" />
							</Button>
						{:else}
							<span class="text-muted-foreground">{mb.numberLater}</span>
						{/if}
					</dd>
				</div>
			{/if}
			{#if booking.pickup_at}
				<div class="flex justify-between gap-4">
					<dt class="text-muted-foreground">{mb.pickupAt}</dt>
					<dd class="text-right">{formatDateTime(booking.pickup_at, locale.current)}</dd>
				</div>
			{/if}
			<div class="flex justify-between gap-4">
				<dt class="text-muted-foreground">{mb.price}</dt>
				<dd class="tabular-nums">{formatRupiah(booking.price)}</dd>
			</div>
		</dl>
	{/if}
	{#if canRefresh || canCancel || booking.track_url}
		<div class="flex flex-wrap gap-2 pt-1">
			{#if canRefresh}
				<Button
					variant="outline"
					size="sm"
					disabled={refresh.isPending}
					onclick={() => refresh.mutate()}
				>
					<RefreshCwIcon class={refresh.isPending ? 'animate-spin' : ''} aria-hidden="true" />
					{m.orders.actions.refresh_courier}
				</Button>
			{/if}
			{#if booking.track_url}
				<Button href={booking.track_url} target="_blank" rel="noopener" variant="outline" size="sm">
					<ExternalLinkIcon aria-hidden="true" />
					{mb.trackPage}
				</Button>
			{/if}
			{#if canCancel}
				<Button
					variant="outline"
					size="sm"
					class="text-destructive hover:text-destructive"
					onclick={onCancel}
				>
					{m.orders.actions.cancel_courier}
				</Button>
			{/if}
		</div>
	{/if}
</section>
