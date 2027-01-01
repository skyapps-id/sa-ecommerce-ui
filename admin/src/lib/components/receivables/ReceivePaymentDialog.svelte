<script lang="ts">
	import { createQuery, useQueryClient } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import type { MoneyMethod } from '@sa-ecommerce/api';
	import * as Dialog from '@sa-ecommerce/ui/components/ui/dialog/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { Skeleton } from '@sa-ecommerce/ui/components/ui/skeleton/index.js';
	import { Label } from '@sa-ecommerce/ui/components/ui/label/index.js';
	import { api, errorMessage } from '@sa-ecommerce/ui/api.js';
	import { formatRupiah } from '@sa-ecommerce/ui/format.js';
	import { clientId, moneyInput } from '#lib/purchasing.js';
	import {
		allocationsOf,
		daysBetween,
		owedBranches,
		RECEIVABLE_KEYS,
		spread
	} from '#lib/receivables.js';
	import { formatDate, nativeSelect, todayJakarta } from '#lib/stock.js';
	import { accountsFor, MONEY_METHODS } from '#lib/storesales.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';

	interface Props {
		open: boolean;
		/** Fixes the customer; otherwise one is picked. */
		customerId?: string;
		/** Starts with this sale ticked. */
		saleId?: string;
	}
	let { open = $bindable(), customerId = '', saleId = '' }: Props = $props();

	const queryClient = useQueryClient();
	const m = $derived(t());
	const mr = $derived(m.receivables);
	const mp = $derived(mr.pay);
	const today = todayJakarta();

	let customer = $state('');
	let branchId = $state('');
	let amount = $state('');
	let method = $state<MoneyMethod>('cash');
	let accountId = $state('');
	let date = $state(today);
	let reference = $state('');
	let notes = $state('');
	/** What goes to each sale; `amount` is always their sum, unless it is more than the debt. */
	let alloc = $state<Record<string, string>>({});
	let busy = $state(false);
	/** One per opening: sending twice records one payment. */
	let request = '';
	let filled = $state(false);
	$effect(() => {
		if (!open) return;
		request = clientId();
		customer = customerId;
		branchId = amount = reference = notes = '';
		method = 'cash';
		date = todayJakarta();
		alloc = {};
		filled = false;
	});

	const owingQ = createQuery(() => ({
		queryKey: ['receivables', 'list', { branch: '' }],
		queryFn: () => api.admin.receivables.list(),
		enabled: open && !customerId
	}));
	const debtQ = createQuery(() => ({
		queryKey: ['receivables', 'debt', customer],
		queryFn: () => api.admin.receivables.debt(customer),
		enabled: open && !!customer
	}));
	const accountsQ = createQuery(() => ({
		queryKey: ['cash', 'accounts', { branch: '', active: true }],
		queryFn: () => api.admin.cash.list({ active: true }),
		enabled: open
	}));

	const all = $derived(customer ? (debtQ.data?.sales ?? []) : []);
	const branches = $derived(owedBranches(all));
	const sales = $derived(all.filter((s) => s.branch_id === branchId));
	const debt = $derived(sales.reduce((sum, s) => sum + Number(s.owed_amount), 0));
	const accounts = $derived(accountsFor(method, accountsQ.data ?? [], branchId));
	const amountNum = $derived(Number(moneyInput(amount)) || 0);
	const tooMuch = $derived(amountNum > debt && sales.length > 0);
	const payOf = (id: string) => Number(moneyInput(alloc[id] ?? '')) || 0;
	const lineOver = $derived(sales.some((s) => payOf(s.id) > Number(s.owed_amount)));
	const lineBad = $derived(sales.some((s) => alloc[s.id]?.trim() && !moneyInput(alloc[s.id])));
	const ticked = $derived(sales.filter((s) => payOf(s.id) > 0).length);

	$effect(() => {
		if (branches.length && !branches.some((b) => b.id === branchId)) branchId = branches[0].id;
	});
	$effect(() => {
		if (!accounts.some((a) => a.id === accountId)) accountId = accounts[0]?.id ?? '';
	});
	// With a sale given, pay all of it once it is known.
	$effect(() => {
		if (!open || !saleId || filled) return;
		const s = all.find((x) => x.id === saleId);
		if (!s) return;
		filled = true;
		branchId = s.branch_id;
		amount = String(Number(s.owed_amount));
		alloc = { [s.id]: amount };
	});

	function restart() {
		amount = '';
		alloc = {};
	}
	/** The first due is paid first. */
	function typedAmount() {
		alloc = spread(amountNum, sales);
	}
	function setLine(id: string, v: string) {
		alloc[id] = v;
		const sum = sales.reduce((total, s) => total + payOf(s.id), 0);
		amount = sum ? String(sum) : '';
	}
	function payAll(on: boolean) {
		amount = on ? String(debt) : '';
		alloc = on ? spread(debt, sales) : {};
	}

	async function submit(e: SubmitEvent) {
		e.preventDefault();
		busy = true;
		try {
			const paid = await api.admin.receivables.payments.create({
				client_id: request,
				customer_id: customer,
				branch_id: branchId,
				business_date: date,
				method,
				cash_account_id: accountId,
				amount: moneyInput(amount),
				reference: reference.trim(),
				notes: notes.trim(),
				allocations: allocationsOf(alloc)
			});
			toast.success(mp.saved(paid.number));
			for (const key of RECEIVABLE_KEYS) {
				void queryClient.invalidateQueries({ queryKey: [key] });
			}
			open = false;
		} catch (err) {
			toast.error(errorMessage(err));
		} finally {
			busy = false;
		}
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
		<Dialog.Header>
			<Dialog.Title>{mp.title}</Dialog.Title>
			<Dialog.Description>{mp.description}</Dialog.Description>
		</Dialog.Header>
		<form class="space-y-4" onsubmit={submit}>
			{#if customerId}
				<p class="font-medium">{debtQ.data?.customer.name ?? '…'}</p>
			{:else}
				<div class="space-y-1.5">
					<Label for="rp-customer">{mr.customer}</Label>
					<select
						id="rp-customer"
						bind:value={customer}
						required
						onchange={restart}
						class="{nativeSelect} w-full"
					>
						<option value="" disabled>{mp.pickCustomer}</option>
						{#each owingQ.data?.list ?? [] as r (r.customer_id)}
							<option value={r.customer_id}>{r.customer} · {formatRupiah(r.debt)}</option>
						{/each}
					</select>
				</div>
			{/if}
			{#if debtQ.isError}
				<p class="text-sm text-destructive">{errorMessage(debtQ.error)}</p>
			{/if}
			{#if branches.length > 1}
				<div class="space-y-1.5">
					<Label for="rp-branch">{m.branches.branch}</Label>
					<select
						id="rp-branch"
						bind:value={branchId}
						onchange={restart}
						disabled={!!saleId}
						class="{nativeSelect} w-full"
					>
						{#each branches as b (b.id)}<option value={b.id}>{b.name}</option>{/each}
					</select>
				</div>
			{/if}

			{#if customer && debtQ.isPending}
				<Skeleton class="h-28 w-full" />
			{:else if customer && debtQ.data && !sales.length}
				<p class="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
					{mr.noOpenSales}
				</p>
			{:else if sales.length}
				<div class="rounded-lg border" role="group" aria-label={mp.allocations}>
					<div
						class="flex items-center gap-3 border-b bg-muted/40 px-3 py-2 text-sm font-medium text-muted-foreground"
					>
						<input
							type="checkbox"
							class="size-4 accent-primary"
							aria-label={mp.tickAll}
							checked={ticked === sales.length}
							indeterminate={ticked > 0 && ticked < sales.length}
							onchange={(e) => payAll(e.currentTarget.checked)}
						/>
						<span class="flex-1">{mp.allocations}</span>
						<span class="hidden w-28 text-right sm:block">{mr.owed}</span>
						<span class="w-26 text-right sm:w-32">{mp.paidNow}</span>
					</div>
					<ul class="max-h-64 divide-y overflow-y-auto">
						{#each sales as s (s.id)}
							{const late = $derived(daysBetween(s.due_date, today))}
							{const rest = $derived(Number(s.owed_amount) - payOf(s.id))}
							<li class="flex items-center gap-3 px-3 py-2">
								<input
									type="checkbox"
									id="rpc-{s.id}"
									class="size-4 shrink-0 accent-primary"
									checked={payOf(s.id) > 0}
									onchange={(e) =>
										setLine(s.id, e.currentTarget.checked ? String(Number(s.owed_amount)) : '')}
								/>
								<label for="rpc-{s.id}" class="min-w-0 flex-1 cursor-pointer text-sm">
									<span class="font-mono font-medium whitespace-nowrap">{s.number}</span>
									<span class="block text-xs text-muted-foreground">
										{mr.dueDate}
										{formatDate(s.due_date, locale.current)}
										{#if late > 0}<span class="text-destructive">· {mr.lateN(late)}</span>{/if}
									</span>
									<span class="block text-xs text-muted-foreground tabular-nums sm:hidden">
										{mp.debtOf(formatRupiah(s.owed_amount))}
									</span>
								</label>
								<span class="hidden w-28 text-right text-sm tabular-nums sm:block">
									{formatRupiah(s.owed_amount)}
								</span>
								<div class="w-26 shrink-0 sm:w-32">
									<Input
										inputmode="numeric"
										bind:value={() => alloc[s.id] ?? '', (v) => setLine(s.id, v)}
										placeholder="0"
										autocomplete="off"
										class="text-right font-mono"
										aria-label="{mp.paidNow} {s.number}"
										aria-invalid={rest < 0}
									/>
									{#if payOf(s.id)}
										<p
											class={cn(
												'mt-0.5 text-right text-[11px] tabular-nums',
												rest < 0
													? 'text-destructive'
													: rest
														? 'text-muted-foreground'
														: 'text-success-text'
											)}
										>
											{rest < 0
												? mp.overLine
												: rest
													? mp.left(formatRupiah(String(rest)))
													: mp.settled}
										</p>
									{/if}
								</div>
							</li>
						{/each}
					</ul>
				</div>
			{/if}

			<div class="space-y-1.5">
				<div class="flex items-center justify-between gap-2">
					<Label for="rp-amount">{mp.amount}</Label>
					{#if debt > 0}
						<button
							type="button"
							class="text-xs font-medium text-primary hover:underline"
							onclick={() => payAll(true)}
						>
							{mp.all} · {formatRupiah(String(debt))}
						</button>
					{/if}
				</div>
				<Input
					id="rp-amount"
					inputmode="numeric"
					bind:value={amount}
					oninput={typedAmount}
					required
					autocomplete="off"
					class="text-right font-mono text-base"
					aria-invalid={tooMuch}
					aria-describedby="rp-amount-hint"
				/>
				<p
					id="rp-amount-hint"
					class={cn('text-xs', tooMuch ? 'text-destructive' : 'text-muted-foreground')}
				>
					{tooMuch ? mp.tooMuch : customer ? mp.debtOf(formatRupiah(String(debt))) : ''}
				</p>
			</div>

			<div role="group" aria-label={mp.method} class="grid grid-cols-3 gap-2">
				{#each MONEY_METHODS as p (p)}
					<Button
						type="button"
						variant={method === p ? 'default' : 'outline'}
						aria-pressed={method === p}
						onclick={() => (method = p)}
					>
						{m.storeSales.methods[p]}
					</Button>
				{/each}
			</div>

			<div class="grid gap-4 sm:grid-cols-2">
				<div class="space-y-1.5 sm:col-span-2">
					<Label for="rp-account">{mp.account}</Label>
					<select
						id="rp-account"
						bind:value={accountId}
						required
						disabled={!accounts.length}
						class="{nativeSelect} w-full"
					>
						{#each accounts as a (a.id)}<option value={a.id}>{a.name}</option>{/each}
					</select>
					{#if branchId && accountsQ.data && !accounts.length}
						<p class="text-xs text-destructive">{mp.noAccount}</p>
					{/if}
				</div>
				<div class="space-y-1.5">
					<Label for="rp-date">{mp.date}</Label>
					<Input id="rp-date" type="date" bind:value={date} max={today} required />
				</div>
				<div class="space-y-1.5">
					<Label for="rp-ref">{mp.reference}</Label>
					<Input
						id="rp-ref"
						bind:value={reference}
						maxlength={100}
						placeholder={mp.referencePlaceholder}
					/>
				</div>
			</div>

			<div class="space-y-1.5">
				<Label for="rp-notes">{mp.notes}</Label>
				<Input id="rp-notes" bind:value={notes} maxlength={500} />
			</div>

			<Dialog.Footer>
				<Button type="button" variant="outline" disabled={busy} onclick={() => (open = false)}>
					{m.common.cancel}
				</Button>
				<Button
					type="submit"
					disabled={busy || !branchId || !accountId || !amountNum || tooMuch || lineOver || lineBad}
				>
					{mp.submit}
				</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>
