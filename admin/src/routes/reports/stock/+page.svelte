<script lang="ts">
	import { createQuery } from '@tanstack/svelte-query';
	import type { StockValueRow } from '@sa-ecommerce/api';
	import BranchFilter from '#lib/components/BranchFilter.svelte';
	import DownloadMenu from '#lib/components/reports/DownloadMenu.svelte';
	import ReportStat from '#lib/components/reports/ReportStat.svelte';
	import ShareList from '#lib/components/reports/ShareList.svelte';
	import { reportBranch } from '#lib/report-period.svelte.js';
	import { errorMessage } from '@sa-ecommerce/ui/api.js';
	import type { SheetTable } from '#lib/export.js';
	import { formatRupiah } from '@sa-ecommerce/ui/format.js';
	import { formatQty, todayJakarta } from '#lib/stock.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';

	const mr = $derived(t().reports);
	const ms = $derived(mr.stock);

	const q = createQuery(() => ({
		queryKey: ['reports', 'stock-value', reportBranch.id],
		queryFn: () => reportBranch.api.admin.reports.stockValue()
	}));
	const r = $derived(q.data);
	const table = (): SheetTable => ({
		columns: [
			{ label: mr.profit.item, type: 'text' },
			{ label: ms.variants, type: 'number' },
			{ label: ms.value, type: 'number' }
		],
		rows: [
			{ cells: [ms.byWarehouse], bold: true },
			...(r?.warehouses ?? []).map(line),
			{ cells: [ms.byCategory], bold: true },
			...(r?.categories ?? []).map(line),
			...(r ? [{ cells: [mr.total, String(r.variants), r.total], bold: true }] : [])
		]
	});
	const line = (x: StockValueRow) => ({
		cells: [x.parent ? `${x.parent} › ${x.name}` : x.name, String(x.variants), x.value]
	});
	const share = (rows: StockValueRow[] | undefined) =>
		rows?.map((x) => ({
			id: x.id,
			label: x.parent ? `${x.parent} › ${x.name}` : x.name,
			note: ms.variantsN(x.variants),
			amount: x.value
		}));
</script>

{#if q.isError}
	<p role="alert" class="text-destructive">{errorMessage(q.error)}</p>
{:else}
	<div class="flex flex-wrap items-end gap-3">
		<BranchFilter filter={reportBranch} labelled class="max-sm:w-full sm:w-52" />
		<DownloadMenu title={ms.title} dates={[todayJakarta()]} {table} disabled={!r} />
	</div>

	<div class="grid gap-3 sm:grid-cols-3">
		<ReportStat label={ms.value} value={r && formatRupiah(r.total)} />
		<ReportStat label={ms.variants} value={r && formatQty(r.variants, locale.current)} />
		<ReportStat
			label={ms.uncosted}
			value={r && formatQty(r.uncosted, locale.current)}
			tone={r && r.uncosted > 0 ? 'text-warning-text' : ''}
		>
			{ms.uncostedHelp}
		</ReportStat>
	</div>

	{@render list('by-warehouse', ms.byWarehouse, share(r?.warehouses))}
	{@render list('by-category', ms.byCategory, share(r?.categories))}
{/if}

{#snippet list(id: string, title: string, rows: ReturnType<typeof share>)}
	<ShareList wide {id} {title} {rows} total={r?.total ?? '0'}>
		{#snippet empty()}{ms.empty}{/snippet}
	</ShareList>
{/snippet}
