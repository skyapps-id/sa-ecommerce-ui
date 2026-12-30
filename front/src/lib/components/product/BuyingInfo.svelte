<script lang="ts">
	import QrCodeIcon from '@lucide/svelte/icons/qr-code';
	import TruckIcon from '@lucide/svelte/icons/truck';
	import UndoIcon from '@lucide/svelte/icons/undo-2';
	import { t } from '#lib/i18n/page.js';
	import { cn } from '#lib/utils.js';

	interface Props {
		/** Beside the photo: `column`, or `compact` when little room is left there.
		    `wide` is a strip over the full page width. */
		layout?: 'column' | 'compact' | 'wide';
		class?: string;
	}

	let { layout = 'column', class: className }: Props = $props();

	const m = $derived(t().product.info);
	const items = $derived([
		{ icon: QrCodeIcon, ...m.payment },
		{ icon: TruckIcon, ...m.shipping },
		{ icon: UndoIcon, ...m.cancel }
	]);
</script>

<!-- How buying works here: rows on phones, three columns on larger screens. The
     compact form leaves the titles to screen readers and takes one short line. -->
<ul
	class={cn(
		'grid divide-y rounded-2xl bg-secondary/60 px-4 md:grid-cols-3 md:content-center md:divide-x md:divide-y-0 md:px-0 md:py-4',
		className
	)}
	aria-label={m.label}
>
	{#each items as item (item.title)}
		<li
			class={cn(
				'flex items-center gap-3 py-3 md:py-0',
				layout === 'wide' ? 'md:px-4 lg:px-6' : 'lg:gap-2 lg:px-3',
				layout === 'column' && 'xl:flex-col xl:items-start xl:gap-3 xl:px-5'
			)}
		>
			<span
				class={cn(
					'grid size-10 shrink-0 place-items-center rounded-xl bg-background text-primary shadow-xs',
					layout !== 'wide' && 'lg:max-xl:size-8'
				)}
			>
				<item.icon
					class={cn('size-5', layout !== 'wide' && 'lg:max-xl:size-4')}
					aria-hidden="true"
				/>
			</span>
			<div class="min-w-0">
				<p
					class={cn(
						'text-sm font-semibold',
						layout !== 'wide' && 'lg:sr-only',
						layout === 'column' && 'xl:not-sr-only'
					)}
				>
					{item.title}
				</p>
				<p
					class={cn(
						'mt-0.5 text-sm text-muted-foreground',
						layout !== 'wide' && 'lg:mt-0 lg:max-xl:text-xs'
					)}
				>
					{item.text}
				</p>
			</div>
		</li>
	{/each}
</ul>
