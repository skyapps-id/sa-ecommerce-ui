<script lang="ts">
	import Seo from '#lib/components/Seo.svelte';
	import OrderDetail from '#lib/components/order/OrderDetail.svelte';
	import { t } from '#lib/i18n/page.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
</script>

<Seo title={t().orders.title(data.order.order_no)} noindex />

<div class="bg-muted/40">
	<div class="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8">
		<OrderDetail
			order={data.order}
			payment={data.payment}
			serverTime={data.serverTime}
			refundTo={data.refundTo}
			guest={data.guest}
			{form}
		/>
	</div>
</div>
