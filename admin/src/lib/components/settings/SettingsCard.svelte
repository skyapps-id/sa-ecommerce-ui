<script lang="ts">
	import type { Component, Snippet } from 'svelte';

	interface Props {
		id: string;
		icon: Component;
		title: string;
		help: string;
		class?: string;
		children: Snippet;
	}

	let { id, icon: Icon, title, help, class: className = '', children }: Props = $props();
</script>

<section class="overflow-hidden rounded-xl border bg-card {className}" aria-labelledby={id}>
	<header class="flex items-start gap-3 border-b px-5 py-4 sm:px-6">
		<span class="grid size-10 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
			<Icon class="size-5" aria-hidden="true" />
		</span>
		<div class="min-w-0 space-y-0.5">
			<h2 {id} class="font-semibold">{title}</h2>
			<p class="text-sm text-muted-foreground">{help}</p>
		</div>
	</header>
	<div class="p-5 sm:p-6">{@render children()}</div>
</section>
