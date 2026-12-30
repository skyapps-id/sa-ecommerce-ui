<script lang="ts">
	import { createQuery, useQueryClient } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import CalendarClockIcon from '@lucide/svelte/icons/calendar-clock';
	import CheckIcon from '@lucide/svelte/icons/check';
	import CircleIcon from '@lucide/svelte/icons/circle';
	import InfoIcon from '@lucide/svelte/icons/info';
	import LockIcon from '@lucide/svelte/icons/lock';
	import ReceiptTextIcon from '@lucide/svelte/icons/receipt-text';
	import TriangleAlertIcon from '@lucide/svelte/icons/triangle-alert';
	import type { JournalSource, LedgerLink } from '@sa-ecommerce/api';
	import * as AlertDialog from '#lib/components/ui/alert-dialog/index.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import LedgerAccountSelect from '#lib/components/ledger/LedgerAccountSelect.svelte';
	import SettingsCard from '#lib/components/settings/SettingsCard.svelte';
	import { api, errorMessage } from '#lib/api.js';
	import { formatDateTime, formatRupiah } from '#lib/format.js';
	import { formatMonth, postable } from '#lib/ledger.js';
	import { formatDate, todayJakarta } from '#lib/stock.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';

	const queryClient = useQueryClient();
	const m = $derived(t());
	const ma = $derived(m.accounting);
	const ms = $derived(ma.settings);

	const stateQ = createQuery(() => ({
		queryKey: ['ledger', 'state'],
		queryFn: () => api.admin.ledger.state()
	}));
	const checkQ = createQuery(() => ({
		queryKey: ['ledger', 'close-check'],
		queryFn: () => api.admin.ledger.closeCheck(),
		enabled: !!stateQ.data?.started_at
	}));
	const linksQ = createQuery(() => ({
		queryKey: ['ledger', 'links'],
		queryFn: () => api.admin.ledger.links()
	}));
	const accountsQ = createQuery(() => ({
		queryKey: ['ledger', 'accounts'],
		queryFn: () => api.admin.ledger.accounts.list()
	}));
	const state_ = $derived(stateQ.data);
	const check = $derived(checkQ.data);
	const month = $derived(check?.month ? formatMonth(check.month, locale.current) : '');
	const closedMonth = $derived(
		state_?.closed_through ? formatMonth(state_.closed_through.slice(0, 7), locale.current) : ''
	);
	const categories = $derived((linksQ.data ?? []).filter((l) => l.kind === 'expense_category'));
	const accounts = $derived((accountsQ.data ?? []).filter(postable));

	let date = $state('');
	let filled = false;
	$effect(() => {
		if (state_ && !filled) {
			filled = true;
			date = state_.start_date ?? '';
		}
	});

	let busy = $state(false);
	let asking = $state<'start' | 'close' | 'reopen' | null>(null);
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
	const saveStart = (day: string | null) =>
		run(async () => {
			await api.admin.ledger.setStart(day);
			date = day ?? '';
		}, ms.saved);
	const confirm = $derived(
		asking === 'start'
			? {
					title: ms.startNowTitle,
					body: ms.startNowBody,
					action: ms.startNow,
					run: () => saveStart(date)
				}
			: asking === 'close'
				? {
						title: ms.closeConfirm(month),
						body: ms.closeBody,
						action: ms.close(month),
						run: () => run(() => api.admin.ledger.close(check?.month ?? ''), ms.closed)
					}
				: {
						title: `${ms.reopen(closedMonth)}?`,
						body: ms.reopenBody,
						action: ms.reopenAction,
						run: () => run(() => api.admin.ledger.reopen(), ms.reopened)
					}
	);

	const checks = $derived(
		check
			? [
					{ ok: check.ended, text: ms.checks.ended(month) },
					{ ok: !check.waiting, text: ms.checks.waiting },
					{
						ok: !check.banks.length,
						text: check.banks.length
							? ms.checks.banksLeft(check.banks.join(', '))
							: ms.checks.banks,
						href: check.banks.length ? '/bank-reconciliations' : undefined
					}
				]
			: []
	);

	async function move(l: LedgerLink, accountId: string) {
		try {
			queryClient.setQueryData(
				['ledger', 'links'],
				await api.admin.ledger.saveLink(l.ref_id, accountId)
			);
			toast.success(ms.linkSaved);
		} catch (e) {
			toast.error(errorMessage(e));
			void queryClient.invalidateQueries({ queryKey: ['ledger', 'links'] });
		}
	}
	/** A category's own account keeps its place in the list while it is chosen. */
	const optionsFor = (l: LedgerLink) =>
		(accountsQ.data ?? []).filter((a) => a.id === l.account_id || accounts.includes(a));
</script>

{#if stateQ.isPending}
	<Skeleton class="h-64 w-full" />
{:else if stateQ.isError}
	<p class="text-destructive">{errorMessage(stateQ.error)}</p>
{:else if state_}
	{#if state_.failures.length}
		<section
			class="rounded-xl border border-destructive/30 bg-destructive/5 p-5"
			aria-labelledby="acc-failures"
		>
			<h2 id="acc-failures" class="flex items-center gap-2 font-semibold text-destructive">
				<TriangleAlertIcon class="size-4" aria-hidden="true" />{ms.failuresTitle}
			</h2>
			<p class="mt-1 text-sm">{ms.failuresHelp}</p>
			<ul class="mt-3 space-y-2 text-sm">
				{#each state_.failures as f (`${f.source}:${f.source_id}`)}
					<li>
						<span class="font-medium">{ma.sources[f.source as JournalSource] ?? f.source}</span>
						<span class="text-muted-foreground">· {formatDateTime(f.since, locale.current)}</span>
						<p class="font-mono text-xs wrap-anywhere text-muted-foreground">{f.error}</p>
					</li>
				{/each}
			</ul>
		</section>
	{/if}

	{#if state_.started_at}
		<SettingsCard id="acc-close" icon={LockIcon} title={ms.closeTitle} help={ms.closeHelp}>
			<div class="flex flex-wrap items-center gap-2">
				<Badge variant="success">
					{ms.startedOn(formatDate(state_.start_date ?? '', locale.current))}
				</Badge>
				<span class="text-sm text-muted-foreground">
					{closedMonth ? ms.closedThrough(closedMonth) : ms.neverClosed}
				</span>
			</div>
			{#if check?.month}
				<div class="mt-4 flex flex-wrap items-end justify-between gap-4">
					<ul class="min-w-0 flex-1 basis-72 space-y-2 text-sm">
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
									<span class="sr-only">{c.ok ? ms.done : ms.todo}:</span>
									{#if c.href}
										<a href={c.href} class="underline underline-offset-4">{c.text}</a>
									{:else}
										{c.text}
									{/if}
								</span>
							</li>
						{/each}
						{#if check.clearing_count}
							<li class="flex items-start gap-2 text-muted-foreground">
								<InfoIcon class="mt-0.5 size-4 shrink-0" aria-hidden="true" />
								<a href="/payouts" class="min-w-0 hover:underline">
									{ms.checks.clearing(check.clearing_count, formatRupiah(check.clearing_amount))}
								</a>
							</li>
						{/if}
					</ul>
					<div class="flex flex-wrap gap-2">
						<Button disabled={busy || !check.ready} onclick={() => (asking = 'close')}>
							{ms.close(month)}
						</Button>
						{#if closedMonth}
							<Button variant="ghost" disabled={busy} onclick={() => (asking = 'reopen')}>
								{ms.reopen(closedMonth)}
							</Button>
						{/if}
					</div>
				</div>
			{/if}
		</SettingsCard>
	{:else}
		<SettingsCard id="acc-start" icon={CalendarClockIcon} title={ms.startTitle} help={ms.startHelp}>
			<form
				class="space-y-1.5 sm:max-w-xl"
				onsubmit={(e) => {
					e.preventDefault();
					if (date === todayJakarta()) asking = 'start';
					else void saveStart(date);
				}}
			>
				<Label for="acc-start-date">{ms.startDate}</Label>
				<div class="flex flex-wrap gap-2">
					<Input
						id="acc-start-date"
						type="date"
						bind:value={date}
						min={todayJakarta()}
						required
						class="min-w-40 flex-1"
						aria-describedby={date === todayJakarta() ? 'acc-start-note' : undefined}
					/>
					<Button type="submit" disabled={busy || !date || date === state_.start_date}>
						{ms.save}
					</Button>
					{#if state_.start_date}
						<Button type="button" variant="ghost" disabled={busy} onclick={() => saveStart(null)}>
							{ms.turnOff}
						</Button>
					{/if}
				</div>
				{#if date === todayJakarta()}
					<p id="acc-start-note" class="text-xs text-warning-text">{ms.startToday}</p>
				{/if}
			</form>
		</SettingsCard>
	{/if}

	<SettingsCard id="acc-links" icon={ReceiptTextIcon} title={ms.linksTitle} help={ms.linksHelp}>
		{#if !linksQ.data || !accountsQ.data}
			<Skeleton class="h-40 w-full" />
		{:else}
			<div class="grid gap-x-6 gap-y-4 sm:grid-cols-2 xl:grid-cols-3">
				{#each categories as l (l.ref_id)}
					<div class="min-w-0 space-y-1.5">
						<Label for="link-{l.ref_id}">{l.ref_name}</Label>
						<LedgerAccountSelect
							id="link-{l.ref_id}"
							value={l.account_id}
							accounts={optionsFor(l)}
							onchange={(next) => move(l, next)}
						/>
					</div>
				{/each}
			</div>
		{/if}
	</SettingsCard>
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
