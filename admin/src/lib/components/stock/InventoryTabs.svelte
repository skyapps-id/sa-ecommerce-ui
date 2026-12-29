<script lang="ts">
	import SubTabs from '#lib/components/layout/SubTabs.svelte';
	import { t } from '#lib/i18n/locale.svelte.js';

	const mi = $derived(t().inventory);
	const tabs = $derived([
		{ href: '/stocks', label: mi.tab.stock },
		{ href: '/stocks/movements', label: mi.tab.ledger }
	]);
</script>

<SubTabs label={mi.tabs} {tabs} />
