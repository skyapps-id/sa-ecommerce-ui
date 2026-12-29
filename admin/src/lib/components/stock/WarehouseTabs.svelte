<script lang="ts">
	import SubTabs from './SubTabs.svelte';
	import { t } from '#lib/i18n/locale.svelte.js';

	const mi = $derived(t().inventory);
	const tabs = $derived([
		{ href: '/warehouses', label: mi.tab.warehouses },
		{ href: '/units', label: mi.tab.units }
	]);
</script>

<SubTabs label={mi.tabs} {tabs} />
