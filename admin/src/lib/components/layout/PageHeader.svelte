<script lang="ts">
	import type { Snippet } from 'svelte';
	import ArrowLeftIcon from '@lucide/svelte/icons/arrow-left';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { adminName } from '#lib/brand.svelte.js';

	interface Props {
		title: string;
		description?: string;
		/** A back arrow before the title. */
		back?: { href: string; label: string };
		actions?: Snippet;
	}

	let { title, description, back, actions }: Props = $props();
</script>

<svelte:head>
	<title>{title} | {adminName()}</title>
</svelte:head>

<div class="flex flex-wrap items-end justify-between gap-3">
	<div>
		<div class="flex items-center gap-2">
			{#if back}
				<Button
					variant="ghost"
					size="icon-sm"
					href={back.href}
					aria-label={back.label}
					title={back.label}
				>
					<ArrowLeftIcon aria-hidden="true" />
				</Button>
			{/if}
			<h1 class="text-2xl font-bold tracking-tight">{title}</h1>
		</div>
		{#if description}
			<p class="mt-1 text-muted-foreground">{description}</p>
		{/if}
	</div>
	{#if actions}
		<div class="flex items-center gap-2">{@render actions()}</div>
	{/if}
</div>
