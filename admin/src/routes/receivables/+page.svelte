<script lang="ts">
	import { page } from '$app/state';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import SubTabs from '#lib/components/layout/SubTabs.svelte';
	import DebtList from '#lib/components/receivables/DebtList.svelte';
	import PaymentHistory from '#lib/components/receivables/PaymentHistory.svelte';
	import ReceivePaymentDialog from '#lib/components/receivables/ReceivePaymentDialog.svelte';
	import { may } from '#lib/session.svelte.js';
	import { t } from '#lib/i18n/locale.svelte.js';

	const mr = $derived(t().receivables);
	const paid = $derived(page.url.searchParams.get('tab') === 'payments');
	const tabs = $derived([
		{ href: '/receivables', label: mr.unpaid, current: !paid },
		{ href: '/receivables?tab=payments', label: mr.allTab, current: paid }
	]);

	let payOpen = $state(false);
</script>

<PageHeader title={mr.title} description={mr.description}>
	{#snippet actions()}
		{#if may('receivable.pay')}
			<Button onclick={() => (payOpen = true)}><PlusIcon aria-hidden="true" />{mr.pay.add}</Button>
		{/if}
	{/snippet}
</PageHeader>
<SubTabs label={mr.title} {tabs} />

{#if paid}<PaymentHistory />{:else}<DebtList />{/if}

<ReceivePaymentDialog bind:open={payOpen} />
