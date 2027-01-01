<script lang="ts">
	import { page } from '$app/state';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import SubTabs from '#lib/components/layout/SubTabs.svelte';
	import PayableList from '#lib/components/purchasing/PayableList.svelte';
	import PayDialog from '#lib/components/purchasing/PayDialog.svelte';
	import SupplierPaymentList from '#lib/components/purchasing/SupplierPaymentList.svelte';
	import { BranchFilter as Filter } from '#lib/branch-filter.svelte.js';
	import { may } from '#lib/session.svelte.js';
	import { t } from '#lib/i18n/locale.svelte.js';

	const m = $derived(t());
	const mh = $derived(m.payables);
	const branch = new Filter(page.url.searchParams.get('branch'));
	const paid = $derived(page.url.searchParams.get('tab') === 'payments');
	const tabs = $derived([
		{ href: '/payables', label: mh.unpaid, current: !paid },
		{ href: '/payables?tab=payments', label: mh.allTab, current: paid }
	]);

	let payOpen = $state(false);
</script>

<PageHeader title={mh.title} description={mh.description}>
	{#snippet actions()}
		{#if may('purchase.pay')}
			<Button onclick={() => (payOpen = true)}>
				<PlusIcon aria-hidden="true" />{m.supplierPayments.add}
			</Button>
		{/if}
	{/snippet}
</PageHeader>
<SubTabs label={mh.title} {tabs} />

{#if paid}<SupplierPaymentList {branch} />{:else}<PayableList {branch} />{/if}

<PayDialog bind:open={payOpen} branch={branch.id} />
