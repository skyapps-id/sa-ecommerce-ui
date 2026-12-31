<script lang="ts">
	import { createQuery } from '@tanstack/svelte-query';
	import type { DebtAging } from '@sa-ecommerce/api';
	import * as Table from '@sa-ecommerce/ui/components/ui/table/index.js';
	import TableState from '#lib/components/layout/TableState.svelte';
	import BranchFilter from '#lib/components/BranchFilter.svelte';
	import DownloadMenu from '#lib/components/reports/DownloadMenu.svelte';
	import ReportStat from '#lib/components/reports/ReportStat.svelte';
	import { reportBranch } from '#lib/report-period.svelte.js';
	import type { SheetTable } from '#lib/export.js';
	import { formatRupiah } from '@sa-ecommerce/ui/format.js';
	import { isZero } from '#lib/reports.js';
	import { todayJakarta } from '#lib/stock.js';
	import { t } from '#lib/i18n/locale.svelte.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';

	const m = $derived(t());
	const mr = $derived(m.reports);
	const mh = $derived(mr.payables);

	const q = createQuery(() => ({
		queryKey: ['reports', 'payable-aging', reportBranch.id],
		queryFn: () => reportBranch.api.admin.reports.payableAging()
	}));
	const r = $derived(q.data);
	const rows = $derived(r?.suppliers ?? []);
	const buckets = $derived([
		{ key: 'not_due', label: mh.notDue },
		{ key: 'to_30', label: mh.to30 },
		{ key: 'to_60', label: mh.to60 },
		{ key: 'to_90', label: mh.to90 },
		{ key: 'over_90', label: mh.over90 }
	] as const);
	const late = (d: DebtAging) => String(Number(d.total) - Number(d.not_due));
	const table = (): SheetTable => ({
		columns: [
			{ label: m.purchasing.supplier, type: 'text' },
			{ label: mr.purchases.invoices, type: 'number' },
			...buckets.map((b) => ({ label: b.label, type: 'number' as const })),
			{ label: mr.total, type: 'number' }
		],
		rows: [
			...rows.map((s) => ({
				cells: [s.supplier, String(s.invoices), ...buckets.map((b) => s.debt[b.key]), s.debt.total]
			})),
			...(r
				? [
						{
							cells: [mr.total, '', ...buckets.map((b) => r.total[b.key]), r.total.total],
							bold: true
						}
					]
				: [])
		]
	});
	const shown = (v: string | undefined) => (q.isError ? '-' : v);
</script>

<div class="flex flex-wrap items-end gap-3">
	<BranchFilter filter={reportBranch} labelled class="max-sm:w-full sm:w-52" />
	<DownloadMenu title={mh.title} dates={[todayJakarta()]} {table} disabled={!rows.length} />
</div>

<div class="grid gap-3 sm:grid-cols-3">
	<ReportStat label={mh.debt} value={shown(r && formatRupiah(r.total.total))} />
	<ReportStat label={mh.notDue} value={shown(r && formatRupiah(r.total.not_due))} />
	<ReportStat
		label={mh.late}
		value={shown(r && formatRupiah(late(r.total)))}
		tone={r && !isZero(late(r.total)) ? 'text-destructive' : ''}
	/>
</div>

<div class="overflow-hidden rounded-xl border bg-card shadow-xs">
	<Table.Root>
		<Table.Header>
			<Table.Row>
				<Table.Head>{m.purchasing.supplier}</Table.Head>
				{#each buckets as b (b.key)}
					<Table.Head class="hidden text-right lg:table-cell">{b.label}</Table.Head>
				{/each}
				<Table.Head class="text-right">{mr.total}</Table.Head>
			</Table.Row>
		</Table.Header>
		<Table.Body>
			{#if rows.length === 0}
				<TableState cols={7} pending={q.isPending} error={q.error} empty={mh.empty} />
			{/if}
			{#each rows as s (s.supplier_id)}
				<Table.Row>
					<Table.Cell class="align-top whitespace-normal">
						<a
							href="/purchases?supplier={s.supplier_id}{reportBranch.link}"
							class="font-medium hover:underline"
						>
							{s.supplier}
						</a>
						<p class="text-xs text-muted-foreground">{mr.purchases.invoicesN(s.invoices)}</p>
						<ul class="mt-1 text-xs text-muted-foreground lg:hidden">
							{#each buckets.filter((b) => !isZero(s.debt[b.key])) as b (b.key)}
								<li class={cn(b.key !== 'not_due' && 'text-destructive')}>
									{b.label}: {formatRupiah(s.debt[b.key])}
								</li>
							{/each}
						</ul>
					</Table.Cell>
					{#each buckets as b (b.key)}
						<Table.Cell
							class={cn(
								'hidden text-right align-top tabular-nums lg:table-cell',
								isZero(s.debt[b.key])
									? 'text-muted-foreground'
									: b.key !== 'not_due' && 'text-destructive'
							)}
						>
							{isZero(s.debt[b.key]) ? '-' : formatRupiah(s.debt[b.key])}
						</Table.Cell>
					{/each}
					<Table.Cell class="text-right align-top font-medium tabular-nums">
						{formatRupiah(s.debt.total)}
					</Table.Cell>
				</Table.Row>
			{/each}
		</Table.Body>
	</Table.Root>
</div>
