<script lang="ts">
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import type { Trip } from '@sa-ecommerce/api';
	import { formatRupiah } from '@sa-ecommerce/ui/format.js';
	import { locale, t } from '@sa-ecommerce/ui/i18n/locale.svelte.js';

	/** One trip in a list: its day at the side, then what came of it. */
	let { trip }: { trip: Trip } = $props();
	const md = $derived(t().delivery);
	const at = $derived(new Date(trip.started_at ?? trip.created_at));
	const show = (options: Intl.DateTimeFormatOptions) =>
		new Intl.DateTimeFormat(locale.current === 'en' ? 'en-GB' : 'id-ID', {
			...options,
			timeZone: 'Asia/Jakarta'
		}).format(at);
</script>

<a
	href="/trips/{trip.id}"
	class="flex items-center gap-4 px-4 py-3 outline-none hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset active:bg-muted"
>
	<span class="w-9 shrink-0 text-center">
		<span class="block text-base font-bold tabular-nums">{show({ day: 'numeric' })}</span>
		<span class="block text-note text-muted-foreground">{show({ month: 'short' })}</span>
	</span>
	<span class="min-w-0 flex-1">
		<span class="block text-base font-semibold tabular-nums">
			{trip.status === 'assigned'
				? md.drive.stopsN(trip.stop_count)
				: md.delivered(trip.delivered_count, trip.stop_count)}
		</span>
		<span class="block text-note text-muted-foreground tabular-nums">
			{show({ hour: '2-digit', minute: '2-digit' })}
			{#if trip.status === 'assigned'}· {md.status.assigned}{/if}
			{#if trip.failed_count}
				· <span class="text-destructive">{md.failedN(trip.failed_count)}</span>
			{/if}
		</span>
		{#if Number(trip.cash_held) > 0}
			<span class="block text-note font-medium text-warning-text tabular-nums">
				{md.detail.held}: {formatRupiah(trip.cash_held)}
			</span>
		{/if}
	</span>
	<ChevronRightIcon class="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
</a>
