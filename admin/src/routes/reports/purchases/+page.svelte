<script lang="ts">
	import { createQuery, keepPreviousData } from '@tanstack/svelte-query';
	import * as Table from '@sa-ecommerce/ui/components/ui/table/index.js';
	import TableState from '#lib/components/layout/TableState.svelte';
	import BranchFilter from '#lib/components/BranchFilter.svelte';
	import DownloadMenu from '#lib/components/reports/DownloadMenu.svelte';
	import PeriodFilter from '#lib/components/reports/PeriodFilter.svelte';
	import ReportStat from '#lib/components/reports/ReportStat.svelte';
	import type { SheetTable } from '#lib/export.js';
	import { formatRupiah } from '@sa-ecommerce/ui/format.js';
	import { reportBranch, reportPeriod } from '#lib/report-period.svelte.js';
	import { isZero, validPeriod } from '#lib/reports.js';
	import { t } from '#lib/i18n/locale.svelte.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';

	const m = $derived(t());
	const mr = $derived(m.reports);
	const mb = $derived(mr.purchases);

	const range = $derived({ from: reportPeriod.from, to: reportPeriod.to });
	const q = createQuery(() => ({
		queryKey: ['reports', 'purchases', range, reportBranch.id],
		queryFn: () => reportBranch.api.admin.reports.purchases(range),
		enabled: validPeriod(range),
		placeholderData: keepPreviousData
	}));
	const r = $derived(q.data);
	const rows = $derived(r?.suppliers ?? []);
	const less = (total: string, returns: string) => String(Number(total) - Number(returns));
	const net = (total: string, returns: string) => formatRupiah(less(total, returns));
	const table = (): SheetTable => ({
		columns: [
			{ label: m.purchasing.supplier, type: 'text' },
			{ label: mb.invoices, type: 'number' },
			{ label: mb.total, type: 'number' },
			{ label: mb.returns, type: 'number' },
			{ label: mb.net, type: 'number' }
		],
		rows: [
			...rows.map((s) => ({
				cells: [
					s.supplier || mb.noSupplier,
					String(s.invoices),
					s.total,
					s.returns,
					less(s.total, s.returns)
				]
			})),
			...(r
				? [
						{
							cells: [mr.total, String(r.invoices), r.total, r.returns, less(r.total, r.returns)],
							bold: true
						}
					]
				: [])
		]
	});
	const shown = (v: string | undefined) => (q.isError ? '-' : v);
</script>

<PeriodFilter>
	<BranchFilter filter={reportBranch} labelled class="max-sm:w-full sm:w-52" />
	<DownloadMenu
		title={mb.title}
		dates={[range.from, range.to]}
		{table}
		disabled={!rows.length || q.isPlaceholderData}
	/>
</PeriodFilter>

<div
	class={cn('space-y-6 transition-opacity', q.isPlaceholderData && 'opacity-50')}
	aria-busy={q.isFetching}
>
	<div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
		<ReportStat label={mb.total} value={shown(r && formatRupiah(r.total))}>
			{#if r}{mb.split(formatRupiah(r.cash), formatRupiah(r.credit))}{/if}
		</ReportStat>
		<ReportStat label={mb.returns} value={shown(r && formatRupiah(r.returns))} />
		<ReportStat label={mb.net} value={shown(r && net(r.total, r.returns))} />
		<ReportStat label={mb.tax} value={shown(r && formatRupiah(r.tax))}>{mb.taxHelp}</ReportStat>
	</div>

	<div class="overflow-hidden rounded-xl border bg-card shadow-xs">
		<Table.Root>
			<Table.Header>
				<Table.Row>
					<Table.Head>{m.purchasing.supplier}</Table.Head>
					<Table.Head class="hidden text-right sm:table-cell">{mb.invoices}</Table.Head>
					<Table.Head class="hidden text-right sm:table-cell">{mb.total}</Table.Head>
					<Table.Head class="hidden text-right sm:table-cell">{mb.returns}</Table.Head>
					<Table.Head class="text-right">{mb.net}</Table.Head>
				</Table.Row>
			</Table.Header>
			<Table.Body>
				{#if rows.length === 0}
					<TableState cols={5} pending={q.isPending} error={q.error} empty={mr.noData} />
				{/if}
				{#each rows as s (s.supplier_id)}
					<Table.Row>
						<Table.Cell class="whitespace-normal">
							{#if s.supplier_id}
								<a
									href="/purchases?supplier={s.supplier_id}{reportBranch.link}"
									class="font-medium hover:underline"
								>
									{s.supplier}
								</a>
							{:else}
								<span class="text-muted-foreground">{mb.noSupplier}</span>
							{/if}
							<p class="text-xs text-muted-foreground sm:hidden">
								{mb.invoicesN(s.invoices)}{isZero(s.returns)
									? ''
									: ` · ${mb.returns} ${formatRupiah(s.returns)}`}
							</p>
						</Table.Cell>
						<Table.Cell class="hidden text-right tabular-nums sm:table-cell">
							{s.invoices}
						</Table.Cell>
						<Table.Cell class="hidden text-right tabular-nums sm:table-cell">
							{formatRupiah(s.total)}
						</Table.Cell>
						<Table.Cell class="hidden text-right tabular-nums sm:table-cell">
							{formatRupiah(s.returns)}
						</Table.Cell>
						<Table.Cell class="text-right font-medium tabular-nums">
							{net(s.total, s.returns)}
						</Table.Cell>
					</Table.Row>
				{/each}
			</Table.Body>
		</Table.Root>
	</div>
	{#if r?.more_suppliers}<p class="text-sm text-muted-foreground">{mb.more}</p>{/if}
</div>
