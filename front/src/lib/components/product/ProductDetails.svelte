<script lang="ts">
	import type { Spec } from '@sa-ecommerce/api';
	import ChevronDown from '@lucide/svelte/icons/chevron-down';
	import ListChecks from '@lucide/svelte/icons/list-checks';
	import TextAlignStart from '@lucide/svelte/icons/text-align-start';
	import type { Component } from 'svelte';
	import { t } from '#lib/i18n/page.js';
	import { specIcon } from '#lib/spec-icon.js';

	// Specifications first, for they are what shoppers compare; the story follows.
	let { specs, description }: { specs: Spec[]; description: string } = $props();

	const m = $derived(t().product);

	// A long list would push the description far down, so its tail starts folded.
	const FOLD_ABOVE = 12;
	const SHOWN = 10;
	const highlights = $derived(
		specs.filter((s) => s.is_highlight).map((spec) => ({ spec, icon: specIcon(spec.name) }))
	);
	// What the tiles already say is not said again in the list.
	const rest = $derived(specs.filter((s) => !s.is_highlight));
	const folds = $derived(rest.length > FOLD_ABOVE);
	let open = $state(false);
</script>

{#snippet heading(id: string, Icon: Component, text: string)}
	<h2 {id} class="flex items-center gap-3 self-start text-lg font-semibold">
		<span
			class="grid size-10 shrink-0 place-items-center rounded-xl bg-secondary text-primary"
			aria-hidden="true"
		>
			<Icon class="size-5" />
		</span>
		{text}
	</h2>
{/snippet}

<div class="mt-10 divide-y rounded-3xl border bg-card shadow-xs">
	{#if specs.length}
		<section
			class="grid gap-x-10 gap-y-4 p-5 sm:p-8 lg:grid-cols-[1fr_4fr]"
			aria-labelledby="specs-title"
		>
			{@render heading('specs-title', ListChecks, m.specs)}
			<div class="min-w-0">
				{#if highlights.length}
					<dl
						class="grid grid-cols-2 gap-3 {rest.length ? 'mb-5' : ''} {[
							'',
							'xl:grid-cols-3',
							'xl:grid-cols-4'
						][highlights.length - 2] ?? ''}"
					>
						{#each highlights as { spec, icon: Icon } (spec.name)}
							<!-- An odd last one takes the whole row while there are two columns. -->
							<div
								class="min-w-0 odd:last:col-span-2 {highlights.length > 1
									? 'xl:odd:last:col-span-1'
									: ''} rounded-2xl bg-muted/60 p-4"
							>
								<Icon class="size-6 text-primary" aria-hidden="true" />
								<dt class="mt-3 text-xs text-muted-foreground">{spec.name}</dt>
								<dd class="mt-0.5 text-sm leading-snug font-semibold wrap-anywhere">
									{spec.value}
								</dd>
							</div>
						{/each}
					</dl>
				{/if}
				<!-- The top line of each column hides behind overflow-hidden. -->
				<div class="overflow-hidden">
					<dl id="specs-list" class="-mt-px gap-x-10 text-sm md:columns-2">
						{#each rest as s, i (s.name)}
							<div
								class="grid break-inside-avoid grid-cols-[2fr_3fr] gap-4 border-t py-3"
								hidden={folds && !open && i >= SHOWN}
							>
								<dt class="wrap-anywhere text-muted-foreground">{s.name}</dt>
								<dd class="font-semibold wrap-anywhere">{s.value}</dd>
							</div>
						{/each}
					</dl>
				</div>
				{#if folds}
					<button
						type="button"
						class="mt-3 flex h-11 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-secondary text-sm font-semibold text-primary transition-colors hover:bg-secondary/70 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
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
		<section
			class="grid gap-x-10 gap-y-4 p-5 sm:p-8 lg:grid-cols-[1fr_4fr]"
			aria-labelledby="description-title"
		>
			{@render heading('description-title', TextAlignStart, m.description)}
			<p class="max-w-prose min-w-0 leading-relaxed wrap-break-word whitespace-pre-line lg:pt-2">
				{description}
			</p>
		</section>
	{/if}
</div>
