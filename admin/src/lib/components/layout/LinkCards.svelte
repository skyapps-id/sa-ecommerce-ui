<script lang="ts">
	import type { Component } from 'svelte';

	interface Props {
		id: string;
		title: string;
		cards: { href: string; label: string; description: string; icon: Component }[];
	}

	let { id, title, cards }: Props = $props();
</script>

<!-- A titled group of pages, as on Reports and Settings. -->
<section aria-labelledby={id}>
	<h2 {id} class="mb-3 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
		{title}
	</h2>
	<ul class="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
		{#each cards as c (c.href)}
			<li>
				<a
					href={c.href}
					class="flex h-full items-start gap-4 rounded-xl border bg-card p-4 shadow-xs transition-colors hover:border-primary/50 hover:bg-muted/40"
				>
					<span
						class="grid size-10 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary"
					>
						<c.icon class="size-5" aria-hidden="true" />
					</span>
					<span class="min-w-0">
						<span class="block font-semibold">{c.label}</span>
						<span class="mt-0.5 block text-muted-foreground">{c.description}</span>
					</span>
				</a>
			</li>
		{/each}
	</ul>
</section>
