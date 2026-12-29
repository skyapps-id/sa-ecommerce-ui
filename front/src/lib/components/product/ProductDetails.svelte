<script lang="ts">
	import type { Spec } from '@sa-ecommerce/api';
	import ChevronDown from '@lucide/svelte/icons/chevron-down';
	import { t } from '#lib/i18n/page.js';

	// Specifications first, for they are what shoppers compare; the story follows.
	let { specs, description }: { specs: Spec[]; description: string } = $props();

	const m = $derived(t().product);

	// A long list would push the description far down, so its tail starts folded.
	const FOLD_ABOVE = 12;
	const SHOWN = 10;
	const folds = $derived(specs.length > FOLD_ABOVE);
	let open = $state(false);
</script>

{#if specs.length}
	<section class="mt-10" aria-labelledby="specs-title">
		<h2 id="specs-title" class="text-lg font-semibold">{m.specs}</h2>
		<div class="mt-3 overflow-hidden rounded-2xl border">
			<dl id="specs-list" class="divide-y text-sm">
				{#each specs as s, i (s.name)}
					<div class="grid grid-cols-[2fr_3fr]" hidden={folds && !open && i >= SHOWN}>
						<dt class="bg-muted/50 px-4 py-3 wrap-anywhere text-muted-foreground">{s.name}</dt>
						<dd class="px-4 py-3 font-medium wrap-anywhere">{s.value}</dd>
					</div>
				{/each}
			</dl>
			{#if folds}
				<button
					type="button"
					class="flex h-11 w-full cursor-pointer items-center justify-center gap-1.5 border-t text-sm font-semibold text-primary transition-colors hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset"
					aria-expanded={open}
					aria-controls="specs-list"
					onclick={() => (open = !open)}
				>
					{open ? m.specsLess : m.specsAll(specs.length)}
					<ChevronDown
						class="size-4 transition-transform motion-reduce:transition-none {open
							? 'rotate-180'
							: ''}"
						aria-hidden="true"
					/>
				</button>
			{/if}
		</div>
	</section>
{/if}

{#if description}
	<section class="mt-8" aria-labelledby="description-title">
		<h2 id="description-title" class="text-lg font-semibold">{m.description}</h2>
		<p
			class="mt-2 max-w-prose leading-relaxed wrap-break-word whitespace-pre-line text-muted-foreground"
		>
			{description}
		</p>
	</section>
{/if}
