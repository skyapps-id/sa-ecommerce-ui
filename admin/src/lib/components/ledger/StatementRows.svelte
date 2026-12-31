<script lang="ts">
	import type { StatementRow } from '@sa-ecommerce/api';
	import * as Table from '@sa-ecommerce/ui/components/ui/table/index.js';
	import { formatLedger, accountName } from '#lib/ledger.js';
	import { locale } from '#lib/i18n/locale.svelte.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';

	/** One amount per column; "" leaves the cell empty. */
	type Cells = string[];
	interface Props {
		title?: string;
		/** What the group is, in plain words. */
		help?: string;
		rows: { row: Pick<StatementRow, 'account_id' | 'code' | 'name' | 'name_en'>; cells: Cells }[];
		/** Shown when there are no rows. */
		empty?: string;
		total?: { label: string; cells: Cells; strong?: boolean };
		/** Classes of the columns after the first amount, e.g. hidden on phones. */
		extra?: string;
		/** Ends the links to the general ledger, e.g. the branch shown. */
		link?: string;
	}
	let { title, help, rows, empty, total, extra = '', link = '' }: Props = $props();

	const show = (v: string) => (/^-?\d/.test(v) && !v.endsWith('%') ? formatLedger(v) : v);
	const cell = (i: number) =>
		cn(
			'text-right align-top tabular-nums last:pr-5',
			i > 0 ? cn('text-muted-foreground', extra) : extra && 'max-sm:pr-5'
		);
	const loss = (v: string) => v.startsWith('-') && 'text-destructive';
	const cols = $derived(1 + (total?.cells.length ?? rows[0]?.cells.length ?? 1));
</script>

{#if title}
	<Table.Row class="border-b-0 hover:bg-transparent">
		<Table.Head scope="rowgroup" colspan={cols} class="h-auto pt-4 pb-1.5 pl-5 text-foreground">
			{title}
			{#if help}
				<span
					class="block text-xs font-normal tracking-normal whitespace-normal text-muted-foreground normal-case"
				>
					{help}
				</span>
			{/if}
		</Table.Head>
	</Table.Row>
{/if}
{#each rows as { row, cells }, r (row.account_id || row.name)}
	<Table.Row class="border-b-0">
		<Table.Cell class={cn('py-1.5 pl-5 whitespace-normal', r === rows.length - 1 && 'pb-3')}>
			{#if row.account_id}
				<a href="/general-ledger?account={row.account_id}{link}" class="hover:underline">
					<span class="mr-2 font-mono text-xs text-muted-foreground max-sm:hidden">
						{row.code}
					</span>{accountName(row, locale.current)}
				</a>
			{:else}
				{row.name}
			{/if}
		</Table.Cell>
		{#each cells as v, i (i)}
			<Table.Cell class={cn(cell(i), 'py-1.5')}>{show(v)}</Table.Cell>
		{/each}
	</Table.Row>
{:else}
	{#if empty}
		<Table.Row class="border-b-0 hover:bg-transparent">
			<Table.Cell colspan={cols} class="py-1.5 pb-3 pl-5 text-muted-foreground">{empty}</Table.Cell>
		</Table.Row>
	{/if}
{/each}
{#if total}
	<Table.Row
		class={cn(
			'border-t font-semibold',
			total.strong ? 'bg-muted/60 text-base hover:bg-muted/60' : 'hover:bg-transparent'
		)}
	>
		<Table.Cell class="pl-5 whitespace-normal">{total.label}</Table.Cell>
		{#each total.cells as v, i (i)}
			<Table.Cell class={cn(cell(i), i === 0 && total.strong && loss(v))}>{show(v)}</Table.Cell>
		{/each}
	</Table.Row>
{/if}
