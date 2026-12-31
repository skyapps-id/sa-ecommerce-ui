<script lang="ts">
	import { page } from '$app/state';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import { t } from '#lib/i18n/locale.svelte.js';
	import { settingsGroups } from '#lib/settings.js';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	const ms = $derived(t().settings);
	const current = $derived(
		settingsGroups(t())
			.flatMap((g) => g.pages)
			.find((p) => p.href === page.url.pathname)
	);
</script>

{#if current}
	<PageHeader
		title={current.label}
		description={current.description}
		back={{ href: '/settings', label: ms.back }}
	/>
{:else}
	<PageHeader title={ms.title} description={ms.description} />
{/if}

{@render children()}
