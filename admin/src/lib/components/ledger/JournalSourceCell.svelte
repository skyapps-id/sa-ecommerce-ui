<script lang="ts">
	import type { JournalSource } from '@sa-ecommerce/api';
	import { Badge } from '@sa-ecommerce/ui/components/ui/badge/index.js';
	import DocLinks from '#lib/components/DocLinks.svelte';
	import { t } from '#lib/i18n/locale.svelte.js';

	interface Props {
		source: JournalSource;
		sourceId: string | null;
		number: string;
		isVoid: boolean;
	}
	let { source, sourceId, number, isVoid }: Props = $props();
	const ma = $derived(t().accounting);
</script>

<span>{ma.sources[source]}</span>
{#if isVoid}<Badge variant="destructive" class="ml-1">{ma.void}</Badge>{/if}
{#if number}
	<p class="text-xs text-muted-foreground">
		<DocLinks type={source} id={sourceId} {number} />
	</p>
{/if}
