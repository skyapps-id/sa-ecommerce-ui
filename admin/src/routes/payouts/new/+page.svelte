<script lang="ts">
	import { goto } from '$app/navigation';
	import { page as appPage } from '$app/state';
	import { createQuery, useQueryClient } from '@tanstack/svelte-query';
	import { SvelteSet } from 'svelte/reactivity';
	import { toast } from 'svelte-sonner';
	import type { ClearingItem } from '@sa-ecommerce/api';
	import * as Table from '@sa-ecommerce/ui/components/ui/table/index.js';
	import { Badge } from '@sa-ecommerce/ui/components/ui/badge/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { Label } from '@sa-ecommerce/ui/components/ui/label/index.js';
	import AccountSelect from '#lib/components/finance/AccountSelect.svelte';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import TableState from '#lib/components/layout/TableState.svelte';
	import DocSummary from '#lib/components/stock/DocSummary.svelte';
	import { api, errorMessage, fieldErrors } from '@sa-ecommerce/ui/api.js';
	import { byDate, itemKey, payoutTotals, providerName } from '#lib/finance.js';
	import { formatRupiah } from '@sa-ecommerce/ui/format.js';
	import { clientId, moneyInput } from '#lib/purchasing.js';
	import { formatDate, nativeSelect, todayJakarta } from '#lib/stock.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';

	const queryClient = useQueryClient();
	const m = $derived(t());
	const mf = $derived(m.finance);
	const mp = $derived(mf.payouts);
	const provider = $derived(appPage.url.searchParams.get('provider') ?? '');
	const COLS = 5;
	const requestId = clientId();

	let date = $state(todayJakarta());
	let accountId = $state('');
	let reference = $state('');
	let notes = $state('');
	let channelId = $state('');
	let feeTyped = $state<string | null>(null);
	let errors = $state<Record<string, string>>({});
	let busy = $state(false);
	const selected = new SvelteSet<string>();

	const outstandingQ = createQuery(() => ({
		queryKey: ['finance', 'outstanding'],
		queryFn: () => api.admin.finance.payouts.outstanding()
	}));
	const channels = $derived((outstandingQ.data ?? []).filter((c) => c.provider === provider));
	const pendingQ = createQuery(() => ({
		queryKey: ['finance', 'pending', { provider, channelId }],
		queryFn: () =>
			api.admin.finance.payouts.pending({ provider, channel_id: channelId || undefined }),
		enabled: !!provider
	}));
	const items = $derived(pendingQ.data?.list ?? []);
	const groups = $derived(byDate(items));

	// The account set for the method under Settings → Payments.
	let accountFilled = false;
	$effect(() => {
		if (accountFilled || !outstandingQ.data) return;
		accountFilled = true;
		accountId ||= channels.find((c) => c.cash_account_id)?.cash_account_id ?? '';
	});

	const chosen = $derived(items.filter((i) => selected.has(itemKey(i))));
	const totals = $derived(payoutTotals(chosen));
	const feeText = $derived(feeTyped ?? String(totals.fee));
	const feeValid = $derived(!feeText.trim() || moneyInput(feeText) !== '');
	const fee = $derived(Number(moneyInput(feeText)) || 0);
	const net = $derived(totals.gross - fee);
	const invalid = $derived(chosen.length > 0 && (totals.gross <= 0 || net < 0));
	const ready = $derived(chosen.length > 0 && !!accountId && !!date && feeValid && !invalid);

	const allOn = (list: ClearingItem[]) =>
		list.length > 0 && list.every((i) => selected.has(itemKey(i)));
	const someOn = (list: ClearingItem[]) =>
		!allOn(list) && list.some((i) => selected.has(itemKey(i)));
	function toggle(list: ClearingItem[]) {
		const on = !allOn(list);
		for (const i of list) {
			if (on) selected.add(itemKey(i));
			else selected.delete(itemKey(i));
		}
	}

	async function post() {
		if (!ready || busy) return;
		busy = true;
		errors = {};
		try {
			const ids = (kind: ClearingItem['kind']) =>
				chosen.filter((i) => i.kind === kind).map((i) => i.id);
			const saved = await api.admin.finance.payouts.create({
				client_id: requestId,
				received_date: date,
				cash_account_id: accountId,
				fee: String(fee),
				reference_no: reference.trim(),
				notes: notes.trim(),
				payment_ids: ids('payment'),
				refund_ids: ids('refund')
			});
			toast.success(mp.posted);
			void queryClient.invalidateQueries({ queryKey: ['finance'] });
			void queryClient.invalidateQueries({ queryKey: ['cash'] });
			await goto(`/payouts/${saved.id}`, { replaceState: true });
		} catch (err) {
			errors = fieldErrors(err);
			toast.error(errorMessage(err));
		} finally {
			busy = false;
		}
	}
</script>

<PageHeader
	title={provider ? `${mp.newTitle} · ${providerName(provider)}` : mp.newTitle}
	back={{ href: '/payouts', label: mp.back }}
/>

<div
	class="grid gap-x-4 gap-y-3 rounded-xl border bg-card p-4 shadow-xs sm:grid-cols-2 lg:grid-cols-4"
>
	<div class="space-y-1.5">
		<Label for="po-date">{mp.received}</Label>
		<Input
			id="po-date"
			type="date"
			bind:value={date}
			max={todayJakarta()}
			required
			aria-invalid={!!errors.received_date}
		/>
	</div>
	<AccountSelect
		id="po-account"
		label={mp.into}
		bind:value={accountId}
		noCash
		invalid={!!errors.cash_account_id}
	/>
	<div class="space-y-1.5">
		<Label for="po-ref">{mp.reference}</Label>
		<Input id="po-ref" bind:value={reference} maxlength={100} />
	</div>
	<div class="space-y-1.5">
		<Label for="po-notes">{mf.notes}</Label>
		<Input id="po-notes" bind:value={notes} maxlength={500} />
	</div>
</div>

<section class="space-y-3" aria-labelledby="po-items">
	<div class="flex flex-wrap items-center justify-between gap-3">
		<h2 id="po-items" class="font-semibold">{mp.itemsTitle}</h2>
		{#if channels.length > 1}
			<select
				aria-label={mp.channel}
				bind:value={channelId}
				onchange={() => selected.clear()}
				class={nativeSelect}
			>
				<option value="">{mp.allChannels}</option>
				{#each channels as c (c.channel_id)}<option value={c.channel_id}>{c.channel}</option>{/each}
			</select>
		{/if}
	</div>
	{#if pendingQ.data?.has_more}
		<p class="text-sm text-warning-text">{mp.more}</p>
	{/if}
	<div class="overflow-hidden rounded-xl border bg-card shadow-xs">
		<Table.Root>
			<Table.Header>
				<Table.Row>
					<Table.Head class="w-0">
						<input
							type="checkbox"
							class="size-4 align-middle accent-primary"
							aria-label={mp.selectAll}
							disabled={!items.length}
							checked={allOn(items)}
							indeterminate={someOn(items)}
							onchange={() => toggle(items)}
						/>
					</Table.Head>
					<Table.Head>{mp.order}</Table.Head>
					<Table.Head class="hidden sm:table-cell">{mp.channel}</Table.Head>
					<Table.Head class="hidden text-right sm:table-cell">{mp.fee}</Table.Head>
					<Table.Head class="text-right">{mf.amount}</Table.Head>
				</Table.Row>
			</Table.Header>
			<Table.Body>
				{#if items.length === 0}
					<TableState
						cols={COLS}
						pending={!!provider && pendingQ.isPending}
						error={pendingQ.error}
						empty={mp.noneWaiting}
					/>
				{/if}
				{#each groups as g, gi (`${g.date}-${gi}`)}
					<Table.Row class="bg-muted/40 hover:bg-muted/40">
						<Table.Cell>
							<input
								type="checkbox"
								class="size-4 align-middle accent-primary"
								aria-label="{mp.selectAll} {formatDate(g.date, locale.current)}"
								checked={allOn(g.items)}
								indeterminate={someOn(g.items)}
								onchange={() => toggle(g.items)}
							/>
						</Table.Cell>
						<Table.Cell colspan={COLS - 1} class="text-sm font-medium">
							{formatDate(g.date, locale.current)}
							<span class="font-normal text-muted-foreground">· {mp.items(g.items.length)}</span>
						</Table.Cell>
					</Table.Row>
					{#each g.items as i (itemKey(i))}
						<Table.Row>
							<Table.Cell class="align-top">
								<input
									id="po-{itemKey(i)}"
									type="checkbox"
									class="size-4 align-middle accent-primary"
									checked={selected.has(itemKey(i))}
									onchange={() => toggle([i])}
								/>
							</Table.Cell>
							<Table.Cell class="align-top whitespace-normal">
								<label for="po-{itemKey(i)}" class="cursor-pointer font-mono">{i.order_no}</label>
								{#if i.kind === 'refund'}
									<Badge variant="outline" class="ml-1">{mp.refund}</Badge>
								{/if}
								<p class="text-xs text-muted-foreground sm:hidden">{i.channel}</p>
							</Table.Cell>
							<Table.Cell class="hidden align-top sm:table-cell">{i.channel}</Table.Cell>
							<Table.Cell
								class="hidden text-right align-top text-muted-foreground tabular-nums sm:table-cell"
							>
								{formatRupiah(i.fee)}
							</Table.Cell>
							<Table.Cell class="text-right align-top tabular-nums">
								{formatRupiah(i.amount)}
							</Table.Cell>
						</Table.Row>
					{/each}
				{/each}
			</Table.Body>
		</Table.Root>
	</div>
</section>

<DocSummary>
	<dl class="space-y-2 text-sm">
		<div class="flex justify-between gap-4">
			<dt class="text-muted-foreground">{mp.chosen}</dt>
			<dd>{mp.items(chosen.length)}</dd>
		</div>
		<div class="flex justify-between gap-4">
			<dt class="text-muted-foreground">{mp.gross}</dt>
			<dd class="tabular-nums">{formatRupiah(String(totals.gross))}</dd>
		</div>
	</dl>
	<div class="flex items-start justify-between gap-4">
		<div class="pt-2">
			<Label for="po-fee" class="font-normal text-muted-foreground">{mp.fee}</Label>
			{#if feeTyped !== null && fee !== totals.fee}
				<p class="mt-1 text-xs text-muted-foreground">
					{mp.feeAuto(formatRupiah(String(totals.fee)))} ·
					<button
						type="button"
						class="font-medium text-primary hover:underline"
						onclick={() => (feeTyped = null)}
					>
						{mp.feeUse}
					</button>
				</p>
			{/if}
		</div>
		<Input
			id="po-fee"
			inputmode="numeric"
			value={feeText}
			oninput={(e) => (feeTyped = e.currentTarget.value)}
			class="w-36 text-right tabular-nums"
			aria-invalid={!feeValid || !!errors.fee}
		/>
	</div>
	<div class="flex justify-between gap-4 border-t pt-3 text-lg font-bold">
		<span>{mp.net}</span>
		<span class="tabular-nums" aria-live="polite">{formatRupiah(String(net))}</span>
	</div>
	{#if invalid}<p class="text-sm text-destructive">{mp.invalid}</p>{/if}
	{#snippet actions()}
		<Button onclick={post} disabled={busy || !ready}>{mp.post}</Button>
	{/snippet}
</DocSummary>
