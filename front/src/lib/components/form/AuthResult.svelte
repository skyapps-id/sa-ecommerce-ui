<script lang="ts">
	import type { Component, Snippet } from 'svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { cn } from '#lib/utils.js';

	interface Props {
		icon: Component;
		title: string;
		text: string;
		/** The one thing to do next. */
		action: { label: string; href: string };
		problem?: boolean;
		children?: Snippet;
	}

	let { icon: Icon, title, text, action, problem = false, children }: Props = $props();
</script>

<!-- How a step of signing in ended: replaces its form. -->
<div role={problem ? 'alert' : 'status'}>
	<span
		class={cn(
			'grid size-14 place-items-center rounded-2xl [&>svg]:size-7',
			problem ? 'bg-destructive/10 text-destructive' : 'bg-primary/10 text-primary'
		)}
		aria-hidden="true"
	>
		<Icon />
	</span>
	<h1 class="mt-5 text-2xl font-bold">{title}</h1>
	<p class="mt-2 wrap-break-word text-muted-foreground">{text}</p>
	{@render children?.()}
	<Button href={action.href} class="mt-6 h-11 w-full md:h-10">{action.label}</Button>
</div>
