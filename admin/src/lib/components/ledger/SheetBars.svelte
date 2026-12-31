<script lang="ts">
	import type { BalanceSheet, LedgerAccountType } from '@sa-ecommerce/api';
	import SplitBar from '#lib/components/ledger/SplitBar.svelte';
	import { cents, formatLedger, fromCents } from '#lib/ledger.js';
	import { isZero } from '#lib/reports.js';
	import { t } from '#lib/i18n/locale.svelte.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';

	/** wide puts the two sides next to each other. */
	let { sheet, wide = false }: { sheet: BalanceSheet; wide?: boolean } = $props();
	const ma = $derived(t().accounting);
	const mo = $derived(ma.overview);

	const of = (...types: LedgerAccountType[]) =>
		fromCents(
			sheet.assets.filter((g) => types.includes(g.type)).reduce((n, g) => n + cents(g.total), 0n)
		);
	const assets = $derived(
		[
			{ label: ma.types.cash_bank, amount: of('cash_bank'), color: 'bg-chart-1' },
			{ label: ma.types.inventory, amount: of('inventory'), color: 'bg-chart-2' },
			{ label: ma.types.receivable, amount: of('receivable'), color: 'bg-chart-3' },
			{
				label: mo.otherAssets,
				amount: of('other_asset', 'fixed_asset'),
				color: 'bg-muted-foreground/50'
			}
		].filter((p) => !isZero(p.amount))
	);
	const funding = $derived([
		{ label: mo.debts, amount: sheet.total_liabilities, color: 'bg-chart-5' },
		{ label: mo.own, amount: sheet.total_equity, color: 'bg-chart-4' }
	]);
	const funded = $derived(fromCents(cents(sheet.total_liabilities) + cents(sheet.total_equity)));
</script>

<div class={cn('grid gap-5', wide && 'lg:grid-cols-2 lg:gap-10')}>
	{@render side(mo.owns, sheet.total_assets, assets)}
	{@render side(mo.comesFrom, funded, funding)}
</div>

{#snippet side(label: string, total: string, parts: typeof assets)}
	<div class="min-w-0">
		<div class="mb-2 flex items-baseline justify-between gap-3">
			<span class="font-medium">{label}</span>
			<span class="text-lg font-semibold tracking-tight tabular-nums">{formatLedger(total)}</span>
		</div>
		<SplitBar {parts} />
	</div>
{/snippet}
