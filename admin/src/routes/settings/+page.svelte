<script lang="ts">
	import LinkCards from '#lib/components/layout/LinkCards.svelte';
	import { t } from '#lib/i18n/locale.svelte.js';
	import { canOpen } from '#lib/session.svelte.js';
	import { settingsGroups } from '#lib/settings.js';

	const groups = $derived(
		settingsGroups(t())
			.map((g) => ({ ...g, pages: g.pages.filter((p) => canOpen(p.href)) }))
			.filter((g) => g.pages.length > 0)
	);
</script>

{#each groups as g (g.key)}
	<LinkCards id="group-{g.key}" title={t().settings.groups[g.key]} cards={g.pages} />
{/each}
