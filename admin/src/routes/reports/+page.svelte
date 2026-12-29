<script lang="ts">
	import type { Component } from 'svelte';
	import ChartLineIcon from '@lucide/svelte/icons/chart-line';
	import CreditCardIcon from '@lucide/svelte/icons/credit-card';
	import HourglassIcon from '@lucide/svelte/icons/hourglass';
	import PackageIcon from '@lucide/svelte/icons/package';
	import ShoppingCartIcon from '@lucide/svelte/icons/shopping-cart';
	import type { ReportKey } from '#lib/reports.js';
	import { t } from '#lib/i18n/locale.svelte.js';

	const mr = $derived(t().reports);
	const groups: { key: 'finance' | 'goods'; reports: { key: ReportKey; icon: Component }[] }[] = [
		{
			key: 'finance',
			reports: [
				{ key: 'profit', icon: ChartLineIcon },
				{ key: 'payables', icon: HourglassIcon },
				{ key: 'gateway', icon: CreditCardIcon }
			]
		},
		{
			key: 'goods',
			reports: [
				{ key: 'stock', icon: PackageIcon },
				{ key: 'purchases', icon: ShoppingCartIcon }
			]
		}
	];
</script>

{#each groups as g (g.key)}
	<section aria-labelledby="group-{g.key}">
		<h2
			id="group-{g.key}"
			class="mb-3 text-xs font-semibold tracking-wider text-muted-foreground uppercase"
		>
			{mr.groups[g.key]}
		</h2>
		<ul class="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
			{#each g.reports as r (r.key)}
				<li>
					<a
						href="/reports/{r.key}"
						class="flex h-full items-start gap-4 rounded-xl border bg-card p-4 shadow-xs transition-colors hover:border-primary/50 hover:bg-muted/40"
					>
						<span
							class="grid size-10 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary"
						>
							<r.icon class="size-5" aria-hidden="true" />
						</span>
						<span class="min-w-0">
							<span class="block font-semibold">{mr[r.key].title}</span>
							<span class="mt-0.5 block text-muted-foreground">{mr[r.key].card}</span>
						</span>
					</a>
				</li>
			{/each}
		</ul>
	</section>
{/each}
