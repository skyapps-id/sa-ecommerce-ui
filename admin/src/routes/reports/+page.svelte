<script lang="ts">
	import SearchIcon from '@lucide/svelte/icons/search';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import LinkCards from '#lib/components/layout/LinkCards.svelte';
	import { searchMenu } from '#lib/menu-search.js';
	import { recentReports } from '#lib/recent-reports.js';
	import { reportGroups } from '#lib/report-menu.js';
	import { t } from '#lib/i18n/locale.svelte.js';
	import { canOpen, session } from '#lib/session.svelte.js';

	const mr = $derived(t().reports);
	let query = $state('');

	const groups = $derived(
		reportGroups(t())
			.map((g) => ({ ...g, pages: g.pages.filter((p) => canOpen(p.href)) }))
			.filter((g) => g.pages.length > 0)
	);
	const all = $derived(
		groups.flatMap((g) => g.pages.map((p) => ({ ...p, group: mr.groups[g.key] })))
	);
	const found = $derived(searchMenu(all, query, all.length));
	const recent = $derived(
		recentReports(session.admin?.id ?? '').flatMap((href) => all.find((p) => p.href === href) ?? [])
	);
</script>

<div class="relative max-w-md">
	<label for="report-search" class="sr-only">{mr.search}</label>
	<SearchIcon
		class="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
		aria-hidden="true"
	/>
	<Input
		id="report-search"
		type="search"
		bind:value={query}
		placeholder={mr.search}
		autocomplete="off"
		class="pl-8"
	/>
</div>

{#if query.trim()}
	<p role="status" class={found.length ? 'sr-only' : 'py-10 text-center text-muted-foreground'}>
		{found.length ? mr.foundN(found.length) : mr.notFound(query.trim())}
	</p>
	{#if found.length}
		<LinkCards id="found" title={mr.foundN(found.length)} cards={found} />
	{/if}
{:else}
	{#if recent.length}
		<section aria-labelledby="recent">
			<h2
				id="recent"
				class="mb-3 text-xs font-semibold tracking-wider text-muted-foreground uppercase"
			>
				{mr.recent}
			</h2>
			<ul class="flex flex-wrap gap-2">
				{#each recent as r (r.href)}
					<li>
						<a
							href={r.href}
							class="inline-flex min-h-9 items-center gap-2 rounded-lg border bg-card px-3 py-1.5 font-medium shadow-xs transition-colors hover:border-primary/50 hover:bg-muted/40"
						>
							<r.icon class="size-4 shrink-0 text-primary" aria-hidden="true" />
							{r.label}
						</a>
					</li>
				{/each}
			</ul>
		</section>
	{/if}
	{#each groups as g (g.key)}
		<LinkCards id="group-{g.key}" title={mr.groups[g.key]} cards={g.pages} />
	{/each}
{/if}
