<script lang="ts">
	import { createQuery, useQueryClient } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import CalendarClockIcon from '@lucide/svelte/icons/calendar-clock';
	import ReceiptTextIcon from '@lucide/svelte/icons/receipt-text';
	import TriangleAlertIcon from '@lucide/svelte/icons/triangle-alert';
	import type { JournalSource, LedgerFailure, LedgerLink } from '@sa-ecommerce/api';
	import * as AlertDialog from '@sa-ecommerce/ui/components/ui/alert-dialog/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { Label } from '@sa-ecommerce/ui/components/ui/label/index.js';
	import { Skeleton } from '@sa-ecommerce/ui/components/ui/skeleton/index.js';
	import LedgerAccountSelect from '#lib/components/ledger/LedgerAccountSelect.svelte';
	import SettingsCard from '#lib/components/settings/SettingsCard.svelte';
	import { api, errorMessage } from '@sa-ecommerce/ui/api.js';
	import { formatDateTime } from '@sa-ecommerce/ui/format.js';
	import {
		fiscalName,
		fiscalStart,
		fiscalYearOf,
		formatMonth,
		postable,
		twelveMonths
	} from '#lib/ledger.js';
	import { formatDate, nativeSelect, todayJakarta } from '#lib/stock.js';
	import { INTL_LOCALE } from '@sa-ecommerce/ui/i18n/index.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';
	import { may } from '#lib/session.svelte.js';

	const queryClient = useQueryClient();
	const m = $derived(t());
	const ma = $derived(m.accounting);
	const ms = $derived(ma.settings);

	const stateQ = createQuery(() => ({
		queryKey: ['ledger', 'state'],
		queryFn: () => api.admin.ledger.state()
	}));
	const linksQ = createQuery(() => ({
		queryKey: ['ledger', 'links'],
		queryFn: () => api.admin.ledger.links()
	}));
	const accountsQ = createQuery(() => ({
		queryKey: ['ledger', 'accounts'],
		queryFn: () => api.admin.ledger.accounts.list()
	}));
	const yearsQ = createQuery(() => ({
		queryKey: ['ledger', 'years'],
		queryFn: () => api.admin.ledger.years()
	}));
	const state_ = $derived(stateQ.data);
	const fiscalMonth = $derived(state_?.fiscal_start_month ?? 1);
	const fiscalYear = $derived(fiscalYearOf(todayJakarta(), fiscalMonth));
	const lastMonth = $derived(twelveMonths(fiscalStart(fiscalYear, fiscalMonth))[11]);
	/** The closing journals of closed years were written for these months. */
	const fiscalLocked = $derived(!yearsQ.data || yearsQ.data.some((y) => y.closed_at));
	const monthNames = $derived(
		Array.from({ length: 12 }, (_, i) =>
			new Intl.DateTimeFormat(INTL_LOCALE[locale.current], {
				month: 'long',
				timeZone: 'UTC'
			}).format(new Date(Date.UTC(2026, i, 1)))
		)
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
	let asking = $state(false);
	async function run(call: () => Promise<unknown>, done: string) {
		busy = true;
		try {
			await call();
			toast.success(done);
		} catch (e) {
			toast.error(errorMessage(e));
		} finally {
			busy = false;
			asking = false;
			void queryClient.invalidateQueries({ queryKey: ['ledger'] });
		}
	}
	const saveStart = (day: string | null) =>
		run(async () => {
			await api.admin.ledger.setStart(day);
			date = day ?? '';
		}, ms.saved);
	const saveFiscalMonth = (month: number) =>
		run(() => api.admin.ledger.setFiscalMonth(month), ms.fiscalSaved);
	/** A day that has come starts the books at once. */
	const startNote = $derived(
		!date || date > todayJakarta() ? '' : date === todayJakarta() ? ms.startToday : ms.startPast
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

{#snippet unbooked(id: string, title: string, help: string, documents: LedgerFailure[])}
	{#if documents.length}
		<section
			class="rounded-xl border border-destructive/30 bg-destructive/5 p-5"
			aria-labelledby={id}
		>
			<h2 {id} class="flex items-center gap-2 font-semibold text-destructive">
				<TriangleAlertIcon class="size-4" aria-hidden="true" />{title}
			</h2>
			<p class="mt-1 text-sm">{help}</p>
			<ul class="mt-3 space-y-2 text-sm">
				{#each documents as d, i (i)}
					<li>
						<span class="font-medium">{ma.sources[d.source as JournalSource] ?? d.source}</span>
						<span class="text-muted-foreground">· {formatDateTime(d.since, locale.current)}</span>
						<p class="font-mono text-xs wrap-anywhere text-muted-foreground">
							{d.error || d.source_id}
						</p>
					</li>
				{/each}
			</ul>
		</section>
	{/if}
{/snippet}

{#if stateQ.isPending}
	<Skeleton class="h-64 w-full" />
{:else if stateQ.isError}
	<p class="text-destructive">{errorMessage(stateQ.error)}</p>
{:else if state_}
	{@render unbooked('acc-failures', ms.failuresTitle, ms.failuresHelp, state_.failures)}
	{@render unbooked('acc-missing', ms.missingTitle, ms.missingHelp, state_.missing)}

	<SettingsCard id="acc-start" icon={CalendarClockIcon} title={ms.startTitle} help={ms.startHelp}>
		<div class="grid items-start gap-x-6 gap-y-5 lg:grid-cols-2">
			<form
				class="min-w-0 space-y-1.5"
				onsubmit={(e) => {
					e.preventDefault();
					if (date <= todayJakarta()) asking = true;
					else void saveStart(date);
				}}
			>
				<Label for="acc-start-date">{ms.startDate}</Label>
				<div class="flex flex-wrap gap-2">
					<Input
						id="acc-start-date"
						type="date"
						bind:value={date}
						required
						disabled={!!state_.started_at || !may('ledger.close')}
						class="min-w-40 flex-1"
						aria-describedby="acc-start-note"
					/>
					{#if !state_.started_at && may('ledger.close')}
						<Button type="submit" disabled={busy || !date || date === state_.start_date}>
							{ms.save}
						</Button>
						{#if state_.start_date}
							<Button type="button" variant="ghost" disabled={busy} onclick={() => saveStart(null)}>
								{ms.turnOff}
							</Button>
						{/if}
					{/if}
				</div>
				<p
					id="acc-start-note"
					class={cn(
						'text-xs',
						startNote && !state_.started_at ? 'text-warning-text' : 'text-muted-foreground'
					)}
				>
					{(!state_.started_at && startNote) || ms.startFieldHelp}
				</p>
			</form>
			<div class="min-w-0 space-y-1.5">
				<Label for="acc-fiscal">{ms.fiscalMonth}</Label>
				<select
					id="acc-fiscal"
					class="{nativeSelect} w-full"
					disabled={busy || fiscalLocked || !may('ledger.close')}
					aria-describedby="acc-fiscal-note"
					bind:value={() => fiscalMonth, (v) => saveFiscalMonth(v)}
				>
					{#each monthNames as name, i (i)}<option value={i + 1}>{name}</option>{/each}
				</select>
				<p id="acc-fiscal-note" class="text-xs text-muted-foreground">
					{fiscalLocked && yearsQ.data
						? ms.fiscalLocked
						: ms.fiscalHelp(
								fiscalName(fiscalYear, fiscalMonth, locale.current),
								formatMonth(lastMonth, locale.current)
							)}
				</p>
			</div>
		</div>
	</SettingsCard>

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
							disabled={!may('ledger.manage')}
							onchange={(next) => move(l, next)}
						/>
					</div>
				{/each}
			</div>
		{/if}
	</SettingsCard>
{/if}

<AlertDialog.Root bind:open={asking}>
	<AlertDialog.Content>
		<AlertDialog.Header>
			<AlertDialog.Title>{ms.startNowTitle}</AlertDialog.Title>
			<AlertDialog.Description>
				{ms.startNowBody(formatDate(date, locale.current))}
			</AlertDialog.Description>
		</AlertDialog.Header>
		<AlertDialog.Footer>
			<AlertDialog.Cancel>{m.common.cancel}</AlertDialog.Cancel>
			<AlertDialog.Action disabled={busy} onclick={() => saveStart(date)}>
				{ms.startNow}
			</AlertDialog.Action>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>
