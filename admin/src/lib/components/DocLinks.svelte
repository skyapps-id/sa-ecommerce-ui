<script lang="ts">
	import { docLinks } from '#lib/stockdocs.js';

	interface Props {
		type: string;
		id: string | null;
		number: string;
		class?: string;
	}
	let { type, id, number, class: className = 'font-mono' }: Props = $props();
</script>

<!-- The documents behind a record; a payment of several orders names each. -->
<span class="inline-flex flex-wrap gap-x-2 gap-y-0.5">
	{#each docLinks(type, id, number) as d (d.number)}
		{#if d.href}
			<a href={d.href} class="{className} hover:underline">{d.number}</a>
		{:else}
			<span>{d.number}</span>
		{/if}
	{/each}
</span>
