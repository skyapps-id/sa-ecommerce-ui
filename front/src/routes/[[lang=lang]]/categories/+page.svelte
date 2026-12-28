<script lang="ts">
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import LayoutGridIcon from '@lucide/svelte/icons/layout-grid';
	import { PUBLIC_SITE_URL } from '$app/env/public';
	import Seo from '#lib/components/Seo.svelte';
	import { categoryIcon } from '#lib/category-icon.js';
	import { href, t } from '#lib/i18n/page.js';
	import type { Component } from 'svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const m = $derived(t());
	const groups = $derived(
		data.groups.map((g) => ({
			...g,
			Icon: categoryIcon([g.slugs?.id, g.slug]),
			summary:
				g.children.length > 0 ? g.children.map((c) => c.name).join(' · ') : m.categories.allProducts
		}))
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

{#snippet tile(link: string, Icon: Component, name: string, summary: string)}
	<a
		href={link}
		class="group flex h-full flex-col rounded-2xl border bg-card p-4 transition-colors duration-200 hover:border-primary hover:bg-secondary/40 focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none sm:p-5"
	>
		<span class="flex items-start justify-between">
			<span
				class="grid size-12 shrink-0 place-items-center rounded-xl bg-secondary text-primary transition-colors duration-200 group-hover:bg-primary group-hover:text-primary-foreground"
			>
				<Icon class="size-6" aria-hidden="true" />
			</span>
			<ChevronRightIcon
				class="size-5 text-muted-foreground transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-primary"
				aria-hidden="true"
			/>
		</span>
		<span class="mt-4 font-heading text-base font-semibold group-hover:text-primary sm:text-lg">
			{name}
		</span>
		<span class="mt-1 line-clamp-2 min-h-[2lh] text-sm text-muted-foreground">{summary}</span>
	</a>
{/snippet}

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
		<!-- Equal tiles: sub-categories are summed up here and listed as chips on
		     each category's own page, so uneven counts cannot make ragged cards. -->
		<ul class="mt-8 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
			{#each groups as g (g.id)}
				<li>{@render tile(href(`/categories/${g.slug}`), g.Icon, g.name, g.summary)}</li>
			{/each}
			<li>
				{@render tile(
					href('/search'),
					LayoutGridIcon,
					m.categories.allProductsTitle,
					m.categories.allProductsText
				)}
			</li>
		</ul>
	{/if}
</div>
