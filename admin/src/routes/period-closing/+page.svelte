<script lang="ts">
	import { createQuery, useQueryClient } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import CheckIcon from '@lucide/svelte/icons/check';
	import CircleIcon from '@lucide/svelte/icons/circle';
	import InfoIcon from '@lucide/svelte/icons/info';
	import ListChecksIcon from '@lucide/svelte/icons/list-checks';
	import * as AlertDialog from '#lib/components/ui/alert-dialog/index.js';
	import * as Table from '#lib/components/ui/table/index.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import LedgerNotice from '#lib/components/ledger/LedgerNotice.svelte';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import SettingsCard from '#lib/components/settings/SettingsCard.svelte';
	import { api, errorMessage } from '#lib/api.js';
	import { formatRupiah } from '#lib/format.js';
	import { closingMonths, formatLedger, formatMonth, type MonthStatus } from '#lib/ledger.js';
	import { nativeSelect, todayJakarta } from '#lib/stock.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';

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
		(yearsQ.data ?? []).some((y) => y.closed_at && closedMonth === `${y.year}-12`)
	);
	const closed = $derived(closedMonth && formatMonth(closedMonth, locale.current));

	const firstYear = $derived(Number((books?.start_date ?? today).slice(0, 4)));
	const lastYear = $derived(
		Math.max(firstYear, Number(today.slice(0, 4)), Number(nextMonth.slice(0, 4)))
	);
	const years = $derived(
		Array.from({ length: lastYear - firstYear + 1 }, (_, i) => String(lastYear - i))
	);
	let chosen = $state('');
	const year = $derived(chosen || nextMonth.slice(0, 4) || String(lastYear));
	const months = $derived(
		closingMonths(Number(year), {
			start: books?.start_date ?? '',
			closedThrough: books?.closed_through ?? '',
			today,
			next: check?.month ?? '',
			ready: check?.ready ?? false
		}).filter((row) => row.status !== 'before')
	);
	const TONE: Record<MonthStatus, 'success' | 'warning' | 'default' | 'secondary'> = {
		before: 'secondary',
		closed: 'success',
		ready: 'default',
		blocked: 'warning',
		running: 'secondary',
		queued: 'secondary',
		future: 'secondary'
	};

	const checks = $derived([
		{ ok: !!check?.ended, text: next ? mc.checks.ended(next) : mc.checks.anyEnded },
		{ ok: !!check && !check.waiting, text: mc.checks.waiting },
		{
			ok: !!check && !check.banks.length,
			text: check?.banks.length ? mc.checks.banksLeft(check.banks.join(', ')) : mc.checks.banks,
			href: check?.banks.length ? '/bank-reconciliations' : undefined
		}
	]);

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
						title: mc.yearConfirm(askedYear),
						body: mc.yearBody,
						action: mc.close(String(askedYear)),
						run: () => run(() => api.admin.ledger.closeYear(askedYear), mc.yearDone)
					}
				: asking === 'reopenYear'
					? {
							title: `${mc.reopen(String(askedYear))}?`,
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
				<ul class="space-y-2 text-sm">
					{#each checks as c (c.text)}
						<li class="flex items-start gap-2">
							{#if c.ok}
								<CheckIcon class="mt-0.5 size-4 shrink-0 text-success-text" aria-hidden="true" />
							{:else}
								<CircleIcon
									class="mt-0.5 size-4 shrink-0 text-muted-foreground"
									aria-hidden="true"
								/>
							{/if}
							<span class="min-w-0">
								<span class="sr-only">{c.ok ? mc.done : mc.todo}:</span>
								{#if c.href}
									<a href={c.href} class="underline underline-offset-4">{c.text}</a>
								{:else}
									{c.text}
								{/if}
							</span>
						</li>
					{/each}
					{#if check?.clearing_count}
						<li class="flex items-start gap-2 text-muted-foreground">
							<InfoIcon class="mt-0.5 size-4 shrink-0" aria-hidden="true" />
							<a href="/payouts" class="min-w-0 hover:underline">
								{mc.checks.clearing(check.clearing_count, formatRupiah(check.clearing_amount))}
							</a>
						</li>
					{/if}
				</ul>
			</div>
			<Button disabled={busy || !check?.ready} onclick={() => (asking = 'close')}>
				{next ? mc.close(next) : mc.title}
			</Button>
		</div>
	</SettingsCard>

	<section class="space-y-3" aria-labelledby="closing-months">
		<div class="flex flex-wrap items-end justify-between gap-3">
			<h2 id="closing-months" class="text-lg font-semibold">{mc.monthsTitle}</h2>
			<div class="w-32">
				<Label for="closing-year" class="sr-only">{mc.year}</Label>
				<select
					id="closing-year"
					class="{nativeSelect} w-full"
					bind:value={() => year, (v) => (chosen = v)}
				>
					{#each years as y (y)}<option value={y}>{y}</option>{/each}
				</select>
			</div>
		</div>
		<div class="overflow-hidden rounded-xl border bg-card shadow-xs">
			<Table.Root aria-label={mc.title}>
				<Table.Header>
					<Table.Row>
						<Table.Head class="pl-5">{mc.month}</Table.Head>
						<Table.Head class="pr-5 text-right">{mc.status}</Table.Head>
					</Table.Row>
				</Table.Header>
				<Table.Body>
					{#each months as row (row.month)}
						<Table.Row>
							<Table.Cell class="h-12 pl-5 font-medium">
								{formatMonth(row.month, locale.current)}
							</Table.Cell>
							<Table.Cell class="pr-5">
								<div class="flex flex-wrap items-center justify-end gap-2">
									{#if row.month === closedMonth && !monthShut}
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
									<Badge variant={TONE[row.status]}>{mc.statuses[row.status]}</Badge>
								</div>
							</Table.Cell>
						</Table.Row>
					{/each}
				</Table.Body>
			</Table.Root>
		</div>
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
								<span class="font-medium">{y.year}</span>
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
									{#if y.ready}
										<Button
											size="sm"
											disabled={busy}
											onclick={() => ((askedYear = y.year), (asking = 'closeYear'))}
										>
											{mc.close(String(y.year))}
										</Button>
									{:else if y.year === lastClosed}
										<Button
											variant="outline"
											size="sm"
											disabled={busy}
											aria-label={mc.reopen(String(y.year))}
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
