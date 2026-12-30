<script lang="ts">
	import QrCodeIcon from '@lucide/svelte/icons/qr-code';
	import TruckIcon from '@lucide/svelte/icons/truck';
	import UndoIcon from '@lucide/svelte/icons/undo-2';
	import { t } from '#lib/i18n/page.js';
	import { cn } from '#lib/utils.js';

	interface Props {
		/** For when little room is left beside the photo. */
		compact?: boolean;
		class?: string;
	}

	let { compact = false, class: className }: Props = $props();

	const m = $derived(t().product.info);
	const items = $derived([
		{ icon: QrCodeIcon, ...m.payment },
		{ icon: TruckIcon, ...m.shipping },
		{ icon: UndoIcon, ...m.cancel }
	]);
</script>

<!-- How buying works here: rows on phones, three columns beside the photo. The
     compact form leaves the titles to screen readers and takes one short line. -->
<ul
	class={cn(
		'grid divide-y rounded-2xl bg-secondary/60 px-4 lg:grid-cols-3 lg:content-center lg:divide-x lg:divide-y-0 lg:px-0 lg:py-4',
		className
	)}
	aria-label={m.label}
>
	{#each items as item (item.title)}
		<li
			class={cn(
				'flex items-center gap-3 py-3 lg:gap-2 lg:px-3 lg:py-0',
				!compact && 'xl:flex-col xl:items-start xl:gap-3 xl:px-5'
			)}
		>
			<span
				class="grid size-10 shrink-0 place-items-center rounded-xl bg-background text-primary shadow-xs lg:max-xl:size-8"
			>
				<item.icon class="size-5 lg:max-xl:size-4" aria-hidden="true" />
			</span>
			<div class="min-w-0">
				<p class={cn('text-sm font-semibold lg:sr-only', !compact && 'xl:not-sr-only')}>
					{item.title}
				</p>
				<p class="mt-0.5 text-sm text-muted-foreground lg:mt-0 lg:max-xl:text-xs">{item.text}</p>
			</div>
		</li>
	{/each}
</ul>
