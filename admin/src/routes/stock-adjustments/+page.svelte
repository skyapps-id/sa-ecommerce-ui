<script lang="ts">
	import DocList from '#lib/components/stock/DocList.svelte';
	import { t } from '#lib/i18n/locale.svelte.js';

	const ma = $derived(t().adjustments);
</script>

<DocList kind="adjustments" title={ma.title} description={ma.description} addLabel={ma.add} />
