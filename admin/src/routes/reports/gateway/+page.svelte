<script lang="ts">
	import { createQuery, keepPreviousData } from '@tanstack/svelte-query';
	import * as Table from '@sa-ecommerce/ui/components/ui/table/index.js';
	import TableState from '#lib/components/layout/TableState.svelte';
	import CompanyWide from '#lib/components/reports/CompanyWide.svelte';
	import DownloadMenu from '#lib/components/reports/DownloadMenu.svelte';
	import PeriodFilter from '#lib/components/reports/PeriodFilter.svelte';
	import ReportStat from '#lib/components/reports/ReportStat.svelte';
	import { api } from '@sa-ecommerce/ui/api.js';
	import type { SheetTable } from '#lib/export.js';
	import { formatRupiah } from '@sa-ecommerce/ui/format.js';
	import { reportPeriod } from '#lib/report-period.svelte.js';
	import { providerName } from '#lib/finance.js';
	import { percentOf, validPeriod } from '#lib/reports.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';

	const mr = $derived(t().reports);
	const mg = $derived(mr.gateway);

	const range = $derived({ from: reportPeriod.from, to: reportPeriod.to });
	const q = createQuery(() => ({
		queryKey: ['reports', 'gateway-fees', range],
		queryFn: () => api.admin.reports.gatewayFees(range),
		enabled: validPeriod(range),
		placeholderData: keepPreviousData
	}));
	const r = $derived(q.data);
	const rows = $derived(r?.channels ?? []);
	const rate = $derived(r && percentOf(r.fee, r.gross, locale.current));
	const table = (): SheetTable => ({
		columns: [
			{ label: mg.source, type: 'text' },
			{ label: mg.channel, type: 'text' },
			...[mg.received, mg.paidOut, mg.fee, mg.net, mg.waitingShort].map((label) => ({
				label,
				type: 'number' as const
			}))
		],
		rows: [
			...rows.map((c) => ({
				cells: [
					providerName(c.provider),
					c.channel,
					c.received_amount,
					c.gross,
					c.fee,
					c.net,
					c.waiting
				]
			})),
			...(r
				? [{ cells: [mr.total, '', r.received, r.gross, r.fee, r.net, r.waiting], bold: true }]
				: [])
		]
	});
	const shown = (v: string | undefined) => (q.isError ? '-' : v);
</script>

<CompanyWide />

<PeriodFilter>
	<DownloadMenu
		scope=""
		title={mg.title}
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
		<ReportStat label={mg.received} value={shown(r && formatRupiah(r.received))}>
			<a href="/reports/payments" class="font-medium text-primary hover:underline">{mg.details}</a>
		</ReportStat>
		<ReportStat label={mg.gross} value={shown(r && formatRupiah(r.gross))}>
			{#if r}{mg.net}: {formatRupiah(r.net)}{/if}
		</ReportStat>
		<ReportStat label={mg.fee} value={shown(r && formatRupiah(r.fee))}>
			{#if rate}{mg.rate(rate)}{/if}
		</ReportStat>
		<ReportStat label={mg.waiting} value={shown(r && formatRupiah(r.waiting))}>
			<a href="/payouts" class="font-medium text-primary hover:underline">{mg.payouts}</a>
		</ReportStat>
	</div>

	<div class="overflow-hidden rounded-xl border bg-card shadow-xs">
		<Table.Root>
			<Table.Header>
				<Table.Row>
					<Table.Head>{mg.source}</Table.Head>
					<Table.Head class="hidden md:table-cell">{mg.channel}</Table.Head>
					<Table.Head class="text-right">{mg.received}</Table.Head>
					<Table.Head class="hidden text-right md:table-cell">{mg.paidOut}</Table.Head>
					<Table.Head class="hidden text-right md:table-cell">{mg.fee}</Table.Head>
					<Table.Head class="hidden text-right lg:table-cell">{mg.net}</Table.Head>
					<Table.Head class="hidden text-right md:table-cell">{mg.waitingShort}</Table.Head>
				</Table.Row>
			</Table.Header>
			<Table.Body>
				{#if rows.length === 0}
					<TableState cols={7} pending={q.isPending} error={q.error} empty={mg.empty} />
				{/if}
				{#each rows as c (c.channel_id)}
					<Table.Row>
						<Table.Cell class="align-top whitespace-normal">
							<span class="font-medium">{providerName(c.provider)}</span>
							<div class="text-xs text-muted-foreground md:hidden">
								<p>{c.channel}</p>
								<p>{mg.paidOut}: {formatRupiah(c.gross)}</p>
								<p>{mg.fee}: {formatRupiah(c.fee)}</p>
								<p>{mg.waitingShort}: {formatRupiah(c.waiting)}</p>
							</div>
						</Table.Cell>
						<Table.Cell class="hidden align-top md:table-cell">{c.channel}</Table.Cell>
						<Table.Cell class="text-right align-top tabular-nums">
							<span class="font-medium">{formatRupiah(c.received_amount)}</span>
							<p class="text-xs text-muted-foreground">{mg.paymentsN(c.received)}</p>
						</Table.Cell>
						<Table.Cell class="hidden text-right align-top tabular-nums md:table-cell">
							{formatRupiah(c.gross)}
							<p class="text-xs text-muted-foreground">{mg.paymentsN(c.payments)}</p>
						</Table.Cell>
						<Table.Cell class="hidden text-right align-top tabular-nums md:table-cell">
							{formatRupiah(c.fee)}
							<p class="text-xs text-muted-foreground">
								{percentOf(c.fee, c.gross, locale.current) ?? '0'}%
							</p>
						</Table.Cell>
						<Table.Cell class="hidden text-right align-top tabular-nums lg:table-cell">
							{formatRupiah(c.net)}
						</Table.Cell>
						<Table.Cell class="hidden text-right align-top tabular-nums md:table-cell">
							{formatRupiah(c.waiting)}
						</Table.Cell>
					</Table.Row>
				{/each}
			</Table.Body>
		</Table.Root>
	</div>
	{#if rows.length > 1}<p class="text-sm text-muted-foreground">{mg.shared}</p>{/if}
</div>
