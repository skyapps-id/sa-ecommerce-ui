<script lang="ts">
	import ImageIcon from '@lucide/svelte/icons/image';
	import { t } from '#lib/i18n/page.js';

	interface Props {
		images: { url: string; alt: string }[];
		/** The product's name, for images without their own text. */
		name: string;
	}

	let { images, name }: Props = $props();

	const m = $derived(t().product);
	let index = $state(0);
	const image = $derived(images[index] ?? images[0]);
</script>

<div class="flex flex-col gap-3 xl:flex-row-reverse xl:items-start">
	<div class="aspect-square min-w-0 overflow-hidden rounded-2xl bg-muted xl:flex-1">
		{#if image}
			<img
				src={image.url}
				alt={image.alt || name}
				width="800"
				height="800"
				fetchpriority="high"
				class="size-full object-cover"
			/>
		{:else}
			<div class="flex size-full items-center justify-center" aria-hidden="true">
				<ImageIcon class="size-16 text-muted-foreground/50" />
			</div>
		{/if}
	</div>
	{#if images.length > 1}
		<ul class="grid grid-cols-5 gap-2 xl:w-18 xl:shrink-0 xl:grid-cols-1" aria-label={m.images}>
			{#each images as img, i (img.url)}
				<li>
					<button
						type="button"
						onclick={() => (index = i)}
						aria-label={m.showImage(i + 1)}
						aria-current={i === index ? 'true' : undefined}
						class="block aspect-square w-full cursor-pointer overflow-hidden rounded-lg border-2 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none {i ===
						index
							? 'border-primary'
							: 'border-transparent'}"
					>
						<img src={img.url} alt="" loading="lazy" class="size-full object-cover" />
					</button>
				</li>
			{/each}
		</ul>
	{/if}
</div>
