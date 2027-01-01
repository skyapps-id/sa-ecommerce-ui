<script lang="ts">
	import { page } from '$app/state';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import { REPORTS } from '#lib/reports.js';
	import { t } from '#lib/i18n/locale.svelte.js';
	import { rememberReport } from '#lib/recent-reports.js';
	import { session } from '#lib/session.svelte.js';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	const mr = $derived(t().reports);
	const table = $derived(
		page.route.id === '/reports/[code]'
			? mr.tables[page.params.code as keyof typeof mr.tables]
			: undefined
	);
	const current = $derived(REPORTS.find((k) => page.url.pathname === `/reports/${k}`));

	$effect(() => {
		if (session.admin && (current || table)) rememberReport(session.admin.id, page.url.pathname);
	});
</script>

{#if current || table}
	<PageHeader
		title={table?.title ?? (current ? mr[current].title : '')}
		description={table?.description ?? (current ? mr[current].description : '')}
		back={{ href: '/reports', label: mr.back }}
	/>
{:else}
	<PageHeader title={mr.title} description={mr.description} />
{/if}

{@render children()}
