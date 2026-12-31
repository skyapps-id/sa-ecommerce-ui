<script lang="ts">
	import type { BranchProfit } from '@sa-ecommerce/api';
	import * as Table from '@sa-ecommerce/ui/components/ui/table/index.js';
	import { formatLedger } from '#lib/ledger.js';
	import { t } from '#lib/i18n/locale.svelte.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';

	interface Props {
		rows: BranchProfit[];
		total: Pick<BranchProfit, 'net_sales' | 'gross_profit' | 'operating_profit' | 'net_profit'>;
		/** Opens the statement of a branch. */
		onpick: (branch: string) => void;
	}
	let { rows, total, onpick }: Props = $props();
	const m = $derived(t());
	const mb = $derived(m.branches);
	const mi = $derived(m.accounting.income);
	const COLUMNS = $derived([
		{ key: 'net_sales', label: mi.netSales, small: true },
		{ key: 'gross_profit', label: mi.grossProfit, small: false },
		{ key: 'operating_profit', label: mi.operatingProfit, small: false },
		{ key: 'net_profit', label: mi.netProfit, small: true }
	] as const);
</script>

<section
	class="overflow-hidden rounded-xl border bg-card shadow-xs"
	aria-labelledby="branch-profit"
>
	<header class="border-b px-5 py-4">
		<h2 id="branch-profit" class="font-semibold">{mb.profitTitle}</h2>
		<p class="text-sm text-muted-foreground">{mb.profitHelp}</p>
	</header>
	<Table.Root>
		<Table.Header>
			<Table.Row>
				<Table.Head class="pl-5">{mb.branch}</Table.Head>
				{#each COLUMNS as c (c.key)}
					<Table.Head class={cn('text-right last:pr-5', !c.small && 'hidden md:table-cell')}>
						{c.label}
					</Table.Head>
				{/each}
			</Table.Row>
		</Table.Header>
		<Table.Body>
			{#each rows as r (r.branch_id)}
				<Table.Row>
					<Table.Cell class="pl-5 font-medium whitespace-normal">
						{#if r.branch_id}
							<button
								type="button"
								class="cursor-pointer text-left text-primary hover:underline"
								onclick={() => onpick(r.branch_id)}
							>
								{r.branch_name}
							</button>
						{:else}
							{mb.company}
						{/if}
					</Table.Cell>
					{#each COLUMNS as c (c.key)}
						{@render amount(r[c.key], c.small)}
					{/each}
				</Table.Row>
			{/each}
			<Table.Row class="bg-muted/60 font-semibold hover:bg-muted/60">
				<Table.Cell class="pl-5">{m.accounting.total}</Table.Cell>
				{#each COLUMNS as c (c.key)}
					{@render amount(total[c.key], c.small)}
				{/each}
			</Table.Row>
		</Table.Body>
	</Table.Root>
</section>

{#snippet amount(v: string, small: boolean)}
	<Table.Cell
		class={cn(
			'text-right tabular-nums last:pr-5',
			!small && 'hidden md:table-cell',
			v.startsWith('-') && 'text-destructive'
		)}
	>
		{formatLedger(v)}
	</Table.Cell>
{/snippet}
