<script lang="ts">
	import Seo from '#lib/components/Seo.svelte';
	import OrderDetail from '#lib/components/order/OrderDetail.svelte';
	import { href, t } from '#lib/i18n/page.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
</script>

<Seo title={t().orders.title(data.order.order_no)} noindex />

<OrderDetail
	order={data.order}
	payment={data.payment}
	serverTime={data.serverTime}
	refundTo={data.refundTo}
	guest={false}
	{form}
	backHref={href('/account/orders')}
/>
