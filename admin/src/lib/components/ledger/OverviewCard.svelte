<script lang="ts">
	import type { Component, Snippet } from 'svelte';
	import ArrowRightIcon from '@lucide/svelte/icons/arrow-right';
	import { Skeleton } from '@sa-ecommerce/ui/components/ui/skeleton/index.js';
	import { errorMessage } from '@sa-ecommerce/ui/api.js';

	interface Props {
		id: string;
		icon: Component;
		title: string;
		note: string;
		link: { href: string; label: string };
		pending: boolean;
		error: unknown;
		children: Snippet;
	}
	let { id, icon: Icon, title, note, link, pending, error, children }: Props = $props();
</script>

<section class="flex flex-col rounded-xl border bg-card shadow-xs" aria-labelledby={id}>
	<header class="flex items-center gap-3 px-5 pt-5">
		<span class="grid size-10 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
			<Icon class="size-5" aria-hidden="true" />
		</span>
		<div class="min-w-0">
			<h2 {id} class="font-semibold">{title}</h2>
			<p class="text-sm text-muted-foreground">{note}</p>
		</div>
	</header>
	<div class="flex-1 p-5">
		{#if pending}
			<Skeleton class="h-40 w-full" />
		{:else if error}
			<p class="text-sm text-destructive">{errorMessage(error)}</p>
		{:else}
			{@render children()}
		{/if}
	</div>
	<a
		href={link.href}
		class="flex items-center justify-between gap-3 rounded-b-xl border-t px-5 py-3 text-sm font-medium text-primary transition-colors hover:bg-muted/40 focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
	>
		{link.label}<ArrowRightIcon class="size-4" aria-hidden="true" />
	</a>
</section>
