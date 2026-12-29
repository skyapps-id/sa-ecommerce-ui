<script lang="ts">
	import DocList from '#lib/components/stock/DocList.svelte';
	import { t } from '#lib/i18n/locale.svelte.js';

	const mt = $derived(t().transfers);
</script>

<DocList kind="transfers" title={mt.title} description={mt.description} addLabel={mt.add} />
