<script lang="ts">
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import { PUBLIC_SITE_URL } from '$app/env/public';
	import Seo from '#lib/components/Seo.svelte';
	import { categoryIcon } from '#lib/category-icon.js';
	import { href, t } from '#lib/i18n/page.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const m = $derived(t());
	const groups = $derived(
		data.groups.map((g) => ({ ...g, Icon: categoryIcon([g.slugs?.id, g.slug]) }))
	);
</script>

<Seo
	title={m.categories.title}
	description={m.categories.description}
	jsonLd={[
		{
			'@type': 'BreadcrumbList',
			itemListElement: [
				{
					'@type': 'ListItem',
					position: 1,
					name: m.nav.home,
					item: `${PUBLIC_SITE_URL}${href('/')}`
				},
				{
					'@type': 'ListItem',
					position: 2,
					name: m.categories.title,
					item: `${PUBLIC_SITE_URL}${href('/categories')}`
				}
			]
		}
	]}
/>

<div class="mx-auto max-w-7xl px-4 py-8 sm:px-6">
	<nav aria-label={m.nav.breadcrumb} class="text-sm text-muted-foreground">
		<ol class="flex flex-wrap items-center gap-1.5">
			<li><a href={href('/')} class="hover:text-foreground hover:underline">{m.nav.home}</a></li>
			<li aria-hidden="true">/</li>
			<li aria-current="page" class="text-foreground">{m.categories.title}</li>
		</ol>
	</nav>

	<h1 class="mt-4 text-3xl font-bold">{m.categories.title}</h1>
	<p class="mt-1 text-muted-foreground">{m.categories.description}</p>

	{#if groups.length === 0}
		<p class="mt-8 rounded-lg border border-dashed p-6 text-muted-foreground">
			{m.home.noCategories}
		</p>
	{:else}
		<ul class="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
			{#each groups as g (g.id)}
				<li class="flex flex-col rounded-2xl border bg-card p-5">
					<a href={href(`/categories/${g.slug}`)} class="group flex items-center gap-3">
						<span
							class="grid size-12 shrink-0 place-items-center rounded-xl bg-secondary text-primary transition-colors duration-200 group-hover:bg-primary group-hover:text-primary-foreground"
						>
							<g.Icon class="size-6" aria-hidden="true" />
						</span>
						<span class="flex-1 font-heading text-lg font-semibold group-hover:text-primary">
							{g.name}
						</span>
						<ChevronRightIcon class="size-5 text-muted-foreground" aria-hidden="true" />
					</a>
					{#if g.children.length > 0}
						<ul class="mt-4 flex flex-wrap gap-2" aria-label={m.category.subcategories}>
							{#each g.children as child (child.id)}
								<li>
									<a
										href={href(`/categories/${child.slug}`)}
										class="inline-flex h-11 items-center rounded-full border px-4 text-sm font-medium transition-colors duration-200 hover:border-primary hover:bg-secondary"
									>
										{child.name}
									</a>
								</li>
							{/each}
						</ul>
					{/if}
				</li>
			{/each}
		</ul>
	{/if}
</div>
