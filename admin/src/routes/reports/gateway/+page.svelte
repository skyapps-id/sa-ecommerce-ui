<script lang="ts">
	import { createQuery, keepPreviousData } from '@tanstack/svelte-query';
	import * as Table from '#lib/components/ui/table/index.js';
	import TableState from '#lib/components/layout/TableState.svelte';
	import PeriodFilter from '#lib/components/reports/PeriodFilter.svelte';
	import ReportStat from '#lib/components/reports/ReportStat.svelte';
	import { api } from '#lib/api.js';
	import { formatRupiah } from '#lib/format.js';
	import { reportPeriod } from '#lib/report-period.svelte.js';
	import { percentOf, validPeriod } from '#lib/reports.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import { cn } from '#lib/utils.js';

	const mr = $derived(t().reports);
	const mg = $derived(mr.gateway);

	const range = $derived({ from: reportPeriod.from, to: reportPeriod.to });
	const q = createQuery(() => ({
		queryKey: ['reports', 'gateway-fees', range],
		queryFn: () => api.admin.reports.gatewayFees(range),
		enabled: validPeriod(range),
		placeholderData: keepPreviousData
	}));
	const waitingQ = createQuery(() => ({
		queryKey: ['finance', 'outstanding'],
		queryFn: () => api.admin.finance.payouts.outstanding()
	}));
	const r = $derived(q.data);
	const rows = $derived(r?.channels ?? []);
	const waiting = $derived(
		waitingQ.data && String(waitingQ.data.reduce((s, c) => s + Number(c.amount), 0))
	);
	const rate = $derived(r && percentOf(r.fee, r.gross, locale.current));
	const shown = (v: string | undefined) => (q.isError ? '-' : v);
</script>

<PeriodFilter />

<div
	class={cn('space-y-6 transition-opacity', q.isPlaceholderData && 'opacity-50')}
	aria-busy={q.isFetching}
>
	<div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
		<ReportStat label={mg.gross} value={shown(r && formatRupiah(r.gross))} />
		<ReportStat label={mg.fee} value={shown(r && formatRupiah(r.fee))}>
			{#if rate}{mg.rate(rate)}{/if}
		</ReportStat>
		<ReportStat label={mg.net} value={shown(r && formatRupiah(r.net))} />
		<ReportStat
			label={mg.waiting}
			value={waitingQ.isError ? '-' : waiting === undefined ? undefined : formatRupiah(waiting)}
		>
			<a href="/payouts" class="font-medium text-primary hover:underline">{mg.payouts}</a>
		</ReportStat>
	</div>

	<div class="overflow-hidden rounded-xl border bg-card shadow-xs">
		<Table.Root>
			<Table.Header>
				<Table.Row>
					<Table.Head>{mg.channel}</Table.Head>
					<Table.Head class="hidden text-right md:table-cell">{mg.payments}</Table.Head>
					<Table.Head class="hidden text-right md:table-cell">{mg.gross}</Table.Head>
					<Table.Head class="text-right">{mg.fee}</Table.Head>
					<Table.Head class="hidden text-right md:table-cell">{mg.percent}</Table.Head>
					<Table.Head class="hidden text-right md:table-cell">{mg.net}</Table.Head>
				</Table.Row>
			</Table.Header>
			<Table.Body>
				{#if rows.length === 0}
					<TableState cols={6} pending={q.isPending} error={q.error} empty={mg.empty} />
				{/if}
				{#each rows as c (c.channel_id)}
					<Table.Row>
						<Table.Cell class="whitespace-normal">
							<span class="font-medium">{c.channel}</span>
							<p class="text-xs text-muted-foreground md:hidden">
								{mg.paymentsN(c.payments)} · {formatRupiah(c.gross)}
							</p>
						</Table.Cell>
						<Table.Cell class="hidden text-right tabular-nums md:table-cell">
							{c.payments}
						</Table.Cell>
						<Table.Cell class="hidden text-right tabular-nums md:table-cell">
							{formatRupiah(c.gross)}
						</Table.Cell>
						<Table.Cell class="text-right font-medium tabular-nums">
							{formatRupiah(c.fee)}
						</Table.Cell>
						<Table.Cell class="hidden text-right tabular-nums md:table-cell">
							{percentOf(c.fee, c.gross, locale.current) ?? '0'}%
						</Table.Cell>
						<Table.Cell class="hidden text-right tabular-nums md:table-cell">
							{formatRupiah(c.net)}
						</Table.Cell>
					</Table.Row>
				{/each}
			</Table.Body>
		</Table.Root>
	</div>
	{#if rows.length > 1}<p class="text-sm text-muted-foreground">{mg.shared}</p>{/if}
</div>
