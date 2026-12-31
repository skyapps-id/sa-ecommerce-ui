<script lang="ts">
	import type { Snippet } from 'svelte';
	import { Skeleton } from '@sa-ecommerce/ui/components/ui/skeleton/index.js';
	import { formatRupiah } from '@sa-ecommerce/ui/format.js';
	import { percentOf } from '#lib/reports.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';

	interface Props {
		id: string;
		title: string;
		help?: string;
		/** undefined while loading. */
		rows: { id: string; label: string; note?: string; amount: string }[] | undefined;
		total: string;
		empty: Snippet;
		/** Two columns on large screens. */
		wide?: boolean;
	}
	let { id, title, help, rows, total, empty, wide = false }: Props = $props();
	const m = $derived(t());
</script>

<!-- Amounts with a bar for their share of the total. -->
<section class="rounded-xl border bg-card shadow-xs" aria-labelledby={id}>
	<header class="border-b px-5 py-4">
		<h2 {id} class="font-semibold">{title}</h2>
		{#if help}<p class="text-sm text-muted-foreground">{help}</p>{/if}
	</header>
	{#if !rows}
		<div class="space-y-4 p-5">
			{#each { length: 3 }, i (i)}<Skeleton class="h-9 w-full" />{/each}
		</div>
	{:else if rows.length === 0}
		<div class="px-5 py-10 text-center text-muted-foreground">{@render empty()}</div>
	{:else}
		<ul class={cn('grid gap-4 p-5', wide && 'gap-x-10 lg:grid-cols-2')}>
			{#each rows as r (r.id)}
				<li>
					<div class="flex items-baseline justify-between gap-3">
						<span class="min-w-0 font-medium">{r.label}</span>
						<span class="shrink-0 font-medium tabular-nums">{formatRupiah(r.amount)}</span>
					</div>
					<div class="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
						<div
							class="h-full rounded-full bg-primary"
							style:width="{Math.max(
								0,
								Math.min(100, (Number(r.amount) / (Number(total) || 1)) * 100)
							)}%"
						></div>
					</div>
					<p class="mt-1 text-xs text-muted-foreground">
						{[r.note, m.reports.share(percentOf(r.amount, total, locale.current) ?? '0')]
							.filter(Boolean)
							.join(' · ')}
					</p>
				</li>
			{/each}
		</ul>
	{/if}
</section>
