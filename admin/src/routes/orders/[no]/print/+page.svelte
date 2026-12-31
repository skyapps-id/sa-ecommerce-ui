<script lang="ts">
	import { page } from '$app/state';
	import { createQuery } from '@tanstack/svelte-query';
	import ArrowLeftIcon from '@lucide/svelte/icons/arrow-left';
	import PrinterIcon from '@lucide/svelte/icons/printer';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Skeleton } from '@sa-ecommerce/ui/components/ui/skeleton/index.js';
	import SubTabs from '#lib/components/layout/SubTabs.svelte';
	import InvoiceSheet from '#lib/components/orders/InvoiceSheet.svelte';
	import ShippingLabel from '#lib/components/orders/ShippingLabel.svelte';
	import { api, errorMessage } from '@sa-ecommerce/ui/api.js';
	import { useBranches } from '#lib/branches.svelte.js';
	import { t } from '#lib/i18n/locale.svelte.js';

	const m = $derived(t());
	const mp = $derived(m.printing);
	const no = $derived(page.params.no ?? '');
	const doc = $derived(page.url.searchParams.get('doc') === 'label' ? 'label' : 'invoice');

	const orderQ = createQuery(() => ({
		queryKey: ['orders', 'detail', no],
		queryFn: () => api.admin.orders.get(no)
	}));
	const storeQ = createQuery(() => ({
		queryKey: ['settings', 'store'],
		queryFn: () => api.admin.settings.store()
	}));
	const branches = useBranches();
	/** The branch it ships from; the order names none when there is only one. */
	const from = $derived(orderQ.data && (orderQ.data.branch?.id || branches.list[0]?.id));
	const shippingQ = createQuery(() => ({
		queryKey: ['branches', from, 'shipping'],
		queryFn: () => api.admin.branches.shipping(from ?? ''),
		enabled: !!from
	}));
	const failed = $derived(orderQ.error ?? storeQ.error ?? branches.q.error ?? shippingQ.error);
	// All three read at once: a query only reports changes of what was read from it.
	const loaded = $derived({
		order: orderQ.data,
		store: storeQ.data,
		origin: shippingQ.data?.origin
	});
	const order = $derived(loaded.order);
	const missing = $derived(
		order && (doc === 'invoice' ? !order.invoice && mp.noInvoice : !order.address && mp.noLabel)
	);
	/** The paper the browser should ask the printer for. */
	const paper = $derived(
		doc === 'label' ? 'size: 100mm 150mm; margin: 0' : 'size: A4; margin: 14mm'
	);
</script>

<svelte:head>
	<title>{mp.tabs[doc]} {no}</title>
	<!-- eslint-disable-next-line svelte/no-at-html-tags -- two fixed strings of our own -->
	{@html `<style>@page { ${paper} } @media print { html, body { background: #fff } }</style>`}
</svelte:head>

<div class="space-y-4 print:hidden">
	<Button href="/orders/{no}" variant="ghost" size="sm" class="-ml-2 w-fit">
		<ArrowLeftIcon aria-hidden="true" />{mp.back}
	</Button>
	<div class="flex flex-wrap items-center justify-between gap-3">
		<h1 class="text-2xl font-semibold tracking-tight">{mp.title}</h1>
		<Button disabled={!order || !!missing || !!failed} onclick={() => window.print()}>
			<PrinterIcon aria-hidden="true" />{mp.print}
		</Button>
	</div>
	<SubTabs
		label={mp.title}
		tabs={[
			{
				href: `/orders/${no}/print?doc=invoice`,
				label: mp.tabs.invoice,
				current: doc === 'invoice'
			},
			{ href: `/orders/${no}/print?doc=label`, label: mp.tabs.label, current: doc === 'label' }
		]}
	/>
	{#if doc === 'label' && !missing}<p class="text-sm text-muted-foreground">{mp.labelHelp}</p>{/if}
</div>

{#if failed}
	<p class="rounded-lg border py-10 text-center text-destructive">{errorMessage(failed)}</p>
{:else if !order || !loaded.store || !loaded.origin}
	<Skeleton class="h-96 w-full" />
{:else if missing}
	<p class="rounded-lg border py-10 text-center text-muted-foreground">{missing}</p>
{:else if doc === 'label'}
	<div class="overflow-x-auto print:overflow-visible">
		<ShippingLabel {order} store={loaded.store} origin={loaded.origin} />
	</div>
{:else}
	<InvoiceSheet {order} store={loaded.store} />
{/if}
