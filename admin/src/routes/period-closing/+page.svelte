<script lang="ts">
	import { createQuery, useQueryClient } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import type { Component } from 'svelte';
	import CircleIcon from '@lucide/svelte/icons/circle';
	import CircleAlertIcon from '@lucide/svelte/icons/circle-alert';
	import CircleCheckIcon from '@lucide/svelte/icons/circle-check';
	import CircleDotIcon from '@lucide/svelte/icons/circle-dot';
	import ListChecksIcon from '@lucide/svelte/icons/list-checks';
	import * as AlertDialog from '@sa-ecommerce/ui/components/ui/alert-dialog/index.js';
	import * as Table from '@sa-ecommerce/ui/components/ui/table/index.js';
	import { Badge } from '@sa-ecommerce/ui/components/ui/badge/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Label } from '@sa-ecommerce/ui/components/ui/label/index.js';
	import { Skeleton } from '@sa-ecommerce/ui/components/ui/skeleton/index.js';
	import ClosingChecks from '#lib/components/ledger/ClosingChecks.svelte';
	import LedgerNotice from '#lib/components/ledger/LedgerNotice.svelte';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import SettingsCard from '#lib/components/settings/SettingsCard.svelte';
	import { api, errorMessage } from '@sa-ecommerce/ui/api.js';
	import {
		closingMonths,
		fiscalName,
		fiscalStart,
		fiscalYearOf,
		formatLedger,
		formatMonth,
		type MonthStatus
	} from '#lib/ledger.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';
	import { nativeSelect, todayJakarta } from '#lib/stock.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import { may } from '#lib/session.svelte.js';

	const queryClient = useQueryClient();
	const m = $derived(t());
	const mc = $derived(m.accounting.periods);

	const stateQ = createQuery(() => ({
		queryKey: ['ledger', 'state'],
		queryFn: () => api.admin.ledger.state()
	}));
	const checkQ = createQuery(() => ({
		queryKey: ['ledger', 'close-check'],
		queryFn: () => api.admin.ledger.closeCheck(),
		enabled: !!stateQ.data?.started_at
	}));
	const yearsQ = createQuery(() => ({
		queryKey: ['ledger', 'years'],
		queryFn: () => api.admin.ledger.years()
	}));
	const books = $derived(stateQ.data);
	/** Only the last closed year can be reopened. */
	const lastClosed = $derived(yearsQ.data?.find((y) => y.closed_at)?.year);
	const check = $derived(checkQ.data);
	const today = todayJakarta();

	/** The month in line; before the books start, the first one there will be. */
	const nextMonth = $derived(check?.month || books?.start_date?.slice(0, 7) || '');
	const next = $derived(nextMonth && formatMonth(nextMonth, locale.current));
	const closedMonth = $derived(books?.closed_through?.slice(0, 7) ?? '');
	const monthShut = $derived(
		(yearsQ.data ?? []).some((y) => y.closed_at && closedMonth === y.end.slice(0, 7))
	);
	const closed = $derived(closedMonth && formatMonth(closedMonth, locale.current));

	const startMonth = $derived(books?.fiscal_start_month ?? 1);
	const yearOf = (day: string) => fiscalYearOf(day, startMonth);
	const name = (y: number) => fiscalName(y, startMonth, locale.current);
	const firstYear = $derived(yearOf(books?.start_date ?? today));
	const lastYear = $derived(
		Math.max(firstYear, yearOf(today), nextMonth ? yearOf(nextMonth) : firstYear)
	);
	const years = $derived(Array.from({ length: lastYear - firstYear + 1 }, (_, i) => lastYear - i));
	let chosen = $state<number | null>(null);
	const year = $derived(chosen ?? (nextMonth ? yearOf(nextMonth) : lastYear));
	const months = $derived(
		closingMonths(fiscalStart(year, startMonth), {
			start: books?.start_date ?? '',
			closedThrough: books?.closed_through ?? '',
			today,
			next: check?.month ?? '',
			ready: check?.ready ?? false
		}).map((row) => ({ ...row, look: LOOK[row.status] }))
	);
	const LOOK: Record<MonthStatus, { icon: Component; tone: string; tile: string }> = {
		before: { icon: CircleIcon, tone: 'text-muted-foreground', tile: 'opacity-70' },
		closed: { icon: CircleCheckIcon, tone: 'text-success-text', tile: 'bg-success/5' },
		ready: { icon: CircleDotIcon, tone: 'text-primary', tile: 'border-primary/50 bg-primary/5' },
		blocked: {
			icon: CircleAlertIcon,
			tone: 'text-warning-text',
			tile: 'border-warning/40 bg-warning/5'
		},
		running: { icon: CircleDotIcon, tone: 'text-primary', tile: 'border-primary/50' },
		queued: { icon: CircleIcon, tone: 'text-muted-foreground', tile: '' },
		future: { icon: CircleIcon, tone: 'text-muted-foreground', tile: 'opacity-70' }
	};

	let busy = $state(false);
	let asking = $state<'close' | 'reopen' | 'closeYear' | 'reopenYear' | null>(null);
	let askedYear = $state(0);
	async function run(call: () => Promise<unknown>, done: string) {
		busy = true;
		try {
			await call();
			toast.success(done);
		} catch (e) {
			toast.error(errorMessage(e));
		} finally {
			busy = false;
			asking = null;
			// Also after a refusal: the checklist may have changed.
			void queryClient.invalidateQueries({ queryKey: ['ledger'] });
		}
	}
	const confirm = $derived(
		asking === 'close'
			? {
					title: mc.closeConfirm(next),
					body: mc.closeBody,
					action: mc.close(next),
					run: () => run(() => api.admin.ledger.close(check?.month ?? ''), mc.closed)
				}
			: asking === 'closeYear'
				? {
						title: mc.yearConfirm(name(askedYear)),
						body: mc.yearBody,
						action: mc.close(name(askedYear)),
						run: () => run(() => api.admin.ledger.closeYear(askedYear), mc.yearDone)
					}
				: asking === 'reopenYear'
					? {
							title: `${mc.reopen(name(askedYear))}?`,
							body: mc.yearReopenBody,
							action: mc.reopenAction,
							run: () => run(() => api.admin.ledger.reopenYear(askedYear), mc.yearReopened)
						}
					: {
							title: `${mc.reopen(closed)}?`,
							body: mc.reopenBody,
							action: mc.reopenAction,
							run: () => run(() => api.admin.ledger.reopen(), mc.reopened)
						}
	);
</script>

<PageHeader title={mc.title} description={mc.description} />
<LedgerNotice />

{#if stateQ.isPending || checkQ.isLoading || yearsQ.isPending}
	<Skeleton class="h-96 w-full" />
{:else if stateQ.isError || checkQ.isError || yearsQ.isError}
	<p class="text-destructive">{errorMessage(stateQ.error ?? checkQ.error ?? yearsQ.error)}</p>
{:else}
	<SettingsCard id="closing-due" icon={ListChecksIcon} title={mc.due} help={mc.help}>
		<div class="flex flex-wrap items-end justify-between gap-4">
			<div class="min-w-0 flex-1 basis-72">
				<ClosingChecks {check} {next} />
			</div>
			{#if may('ledger.close')}
				<Button disabled={busy || !check?.ready} onclick={() => (asking = 'close')}>
					{next ? mc.close(next) : mc.title}
				</Button>
			{/if}
		</div>
	</SettingsCard>

	<section class="space-y-3" aria-labelledby="closing-months">
		<div class="flex flex-wrap items-end justify-between gap-3">
			<h2 id="closing-months" class="text-lg font-semibold">{mc.monthsTitle}</h2>
			<div class={startMonth === 1 ? 'w-32' : 'w-56'}>
				<Label for="closing-year" class="sr-only">{mc.year}</Label>
				<select
					id="closing-year"
					class="{nativeSelect} w-full"
					bind:value={() => year, (v) => (chosen = v)}
				>
					{#each years as y (y)}<option value={y}>{name(y)}</option>{/each}
				</select>
			</div>
		</div>
		<ul class="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
			{#each months as { look, ...row } (row.month)}
				<li
					class={cn(
						'flex min-h-20 flex-col gap-1 rounded-xl border bg-card p-3.5 shadow-xs',
						look.tile
					)}
				>
					<div class="flex items-start justify-between gap-2">
						<span class="font-medium">{formatMonth(row.month, locale.current)}</span>
						<look.icon class={cn('size-5 shrink-0', look.tone)} aria-hidden="true" />
					</div>
					<div class="mt-auto flex flex-wrap items-center justify-between gap-2">
						<span class="text-sm text-muted-foreground">{mc.statuses[row.status]}</span>
						{#if row.month === closedMonth && !monthShut && may('ledger.close')}
							<Button
								variant="outline"
								size="sm"
								disabled={busy}
								aria-label={mc.reopen(closed)}
								onclick={() => (asking = 'reopen')}
							>
								{mc.reopenAction}
							</Button>
						{/if}
					</div>
				</li>
			{/each}
		</ul>
	</section>

	<section class="space-y-3" aria-labelledby="closing-years">
		<div>
			<h2 id="closing-years" class="text-lg font-semibold">{mc.yearsTitle}</h2>
			<p class="text-sm text-muted-foreground">{mc.yearsHelp}</p>
		</div>
		<div class="overflow-hidden rounded-xl border bg-card shadow-xs">
			<Table.Root aria-label={mc.yearsTitle}>
				<Table.Header>
					<Table.Row>
						<Table.Head class="pl-5">{mc.year}</Table.Head>
						<Table.Head class="text-right max-sm:hidden">{mc.profit}</Table.Head>
						<Table.Head class="pr-5 text-right">{mc.status}</Table.Head>
					</Table.Row>
				</Table.Header>
				<Table.Body>
					{#each yearsQ.data ?? [] as y (y.year)}
						<Table.Row>
							<Table.Cell class="h-12 pl-5">
								<span class="font-medium">{name(y.year)}</span>
								<p class="text-xs text-muted-foreground tabular-nums sm:hidden">
									{formatLedger(y.profit)}
								</p>
								{#if y.journal_id}
									<a
										href="/journals/{y.journal_id}"
										class="ml-2 font-mono text-xs text-muted-foreground hover:underline max-sm:ml-0 max-sm:block"
									>
										{y.journal_number}
									</a>
								{/if}
							</Table.Cell>
							<Table.Cell class="text-right tabular-nums max-sm:hidden">
								{formatLedger(y.profit)}
							</Table.Cell>
							<Table.Cell class="pr-5">
								<div class="flex flex-wrap items-center justify-end gap-2">
									{#if y.ready && may('ledger.close')}
										<Button
											size="sm"
											disabled={busy}
											onclick={() => ((askedYear = y.year), (asking = 'closeYear'))}
										>
											{mc.close(name(y.year))}
										</Button>
									{:else if y.year === lastClosed && may('ledger.close')}
										<Button
											variant="outline"
											size="sm"
											disabled={busy}
											aria-label={mc.reopen(name(y.year))}
											onclick={() => ((askedYear = y.year), (asking = 'reopenYear'))}
										>
											{mc.reopenAction}
										</Button>
									{/if}
									{#if !y.ready}
										<Badge variant={y.closed_at ? 'success' : 'secondary'}>
											{y.closed_at ? mc.yearClosed : mc.yearWaiting}
										</Badge>
									{/if}
								</div>
							</Table.Cell>
						</Table.Row>
					{:else}
						<Table.Row>
							<Table.Cell colspan={3} class="h-20 text-center text-muted-foreground">
								{mc.yearsLater}
							</Table.Cell>
						</Table.Row>
					{/each}
				</Table.Body>
			</Table.Root>
		</div>
	</section>
{/if}

<AlertDialog.Root bind:open={() => asking !== null, (o) => !o && (asking = null)}>
	<AlertDialog.Content>
		<AlertDialog.Header>
			<AlertDialog.Title>{confirm.title}</AlertDialog.Title>
			<AlertDialog.Description>{confirm.body}</AlertDialog.Description>
		</AlertDialog.Header>
		<AlertDialog.Footer>
			<AlertDialog.Cancel>{m.common.cancel}</AlertDialog.Cancel>
			<AlertDialog.Action disabled={busy} onclick={confirm.run}>
				{confirm.action}
			</AlertDialog.Action>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>
