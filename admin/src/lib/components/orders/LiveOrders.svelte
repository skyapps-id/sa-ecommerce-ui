<script lang="ts">
	import { goto } from '$app/navigation';
	import { PUBLIC_API_BASE_URL } from '$app/env/public';
	import { useQueryClient } from '@tanstack/svelte-query';
	import { untrack } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { branch } from '@sa-ecommerce/ui/branch.svelte.js';
	import { formatRupiah } from '@sa-ecommerce/ui/format.js';
	import { t } from '#lib/i18n/locale.svelte.js';
	import { watchOrders } from '#lib/order-events.js';

	// Orders change while the admin looks at them: whatever shows them reads again.
	const queryClient = useQueryClient();
	const base = `${PUBLIC_API_BASE_URL.replace(/\/+$/, '')}/v1/admin/orders/events`;
	// An event stream sends no headers.
	const url = $derived(branch.id ? `${base}?branch=${branch.id}` : base);

	$effect(() => {
		const from = url;
		return untrack(() =>
			watchOrders(from, {
				onchange: () => {
					void queryClient.invalidateQueries({ queryKey: ['orders'] });
					void queryClient.invalidateQueries({ queryKey: ['refunds'] });
				},
				onpaid: (o) =>
					toast.info((o.status === 'CONFIRMED' ? t().live.cod : t().live.paid)(o.order_no), {
						description: `${o.contact_name} · ${formatRupiah(o.total)}`,
						duration: 10_000,
						action: { label: t().live.open, onClick: () => goto(`/orders/${o.order_no}`) }
					})
			})
		);
	});
</script>
