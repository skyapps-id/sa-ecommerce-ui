<script lang="ts">
	import { createQuery, useQueryClient } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import type { MoneyMethod } from '@sa-ecommerce/api';
	import * as Dialog from '@sa-ecommerce/ui/components/ui/dialog/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { Label } from '@sa-ecommerce/ui/components/ui/label/index.js';
	import { api, errorMessage } from '@sa-ecommerce/ui/api.js';
	import { formatRupiah } from '@sa-ecommerce/ui/format.js';
	import { clientId, moneyInput } from '#lib/purchasing.js';
	import { allocationsOf, owedBranches, RECEIVABLE_KEYS } from '#lib/receivables.js';
	import { formatDate, nativeSelect, todayJakarta } from '#lib/stock.js';
	import { accountsFor, MONEY_METHODS } from '#lib/storesales.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';

	interface Props {
		open: boolean;
		/** Fixes the buyer; otherwise one is picked. */
		buyerId?: string;
		/** Starts with this sale picked and all it still owes. */
		saleId?: string;
	}
	let { open = $bindable(), buyerId = '', saleId = '' }: Props = $props();

	const queryClient = useQueryClient();
	const m = $derived(t());
	const mr = $derived(m.receivables);
	const mp = $derived(mr.pay);
	const today = todayJakarta();

	let buyer = $state('');
	let branchId = $state('');
	let amount = $state('');
	let method = $state<MoneyMethod>('cash');
	let accountId = $state('');
	let date = $state(today);
	let reference = $state('');
	let notes = $state('');
	let manual = $state(false);
	let alloc = $state<Record<string, string>>({});
	let busy = $state(false);
	/** One per opening: sending twice records one payment. */
	let request = '';
	let filled = $state(false);
	$effect(() => {
		if (!open) return;
		request = clientId();
		buyer = buyerId;
		branchId = amount = reference = notes = '';
		method = 'cash';
		date = todayJakarta();
		manual = !!saleId;
		alloc = {};
		filled = false;
	});

	const owingQ = createQuery(() => ({
		queryKey: ['receivables', 'list', { branch: '' }],
		queryFn: () => api.admin.receivables.list(),
		enabled: open && !buyerId
	}));
	const debtQ = createQuery(() => ({
		queryKey: ['receivables', 'debt', buyer],
		queryFn: () => api.admin.receivables.debt(buyer),
		enabled: open && !!buyer
	}));
	const accountsQ = createQuery(() => ({
		queryKey: ['cash', 'accounts', { branch: '', active: true }],
		queryFn: () => api.admin.cash.list({ active: true }),
		enabled: open
	}));

	const all = $derived(buyer ? (debtQ.data?.sales ?? []) : []);
	const branches = $derived(owedBranches(all));
	const sales = $derived(all.filter((s) => s.branch_id === branchId));
	const debt = $derived(sales.reduce((sum, s) => sum + Number(s.owed_amount), 0));
	const accounts = $derived(accountsFor(method, accountsQ.data ?? [], branchId));
	const amountNum = $derived(Number(moneyInput(amount)) || 0);
	const allocSum = $derived(
		allocationsOf(alloc).reduce((sum, a) => sum + (Number(a.amount) || 0), 0)
	);
	const mismatch = $derived(manual && allocSum !== amountNum);
	const tooMuch = $derived(amountNum > debt && sales.length > 0);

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
	function payAll() {
		amount = String(debt);
		alloc = Object.fromEntries(sales.map((s) => [s.id, String(Number(s.owed_amount))]));
	}

	async function submit(e: SubmitEvent) {
		e.preventDefault();
		busy = true;
		try {
			const paid = await api.admin.receivables.payments.create({
				client_id: request,
				buyer_id: buyer,
				branch_id: branchId,
				business_date: date,
				method,
				cash_account_id: accountId,
				amount: moneyInput(amount),
				reference: reference.trim(),
				notes: notes.trim(),
				allocations: manual && sales.length > 1 ? allocationsOf(alloc) : []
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
	<Dialog.Content class="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
		<Dialog.Header>
			<Dialog.Title>{mp.title}</Dialog.Title>
			<Dialog.Description>{mp.description}</Dialog.Description>
		</Dialog.Header>
		<form class="space-y-4" onsubmit={submit}>
			{#if buyerId}
				<p class="font-medium">{debtQ.data?.buyer.name ?? '…'}</p>
			{:else}
				<div class="space-y-1.5">
					<Label for="rp-buyer">{mr.buyer}</Label>
					<select
						id="rp-buyer"
						bind:value={buyer}
						required
						onchange={restart}
						class="{nativeSelect} w-full"
					>
						<option value="" disabled>{mp.pickBuyer}</option>
						{#each owingQ.data?.list ?? [] as r (r.buyer_id)}
							<option value={r.buyer_id}>{r.buyer} · {formatRupiah(r.debt)}</option>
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

			<div class="space-y-1.5">
				<div class="flex items-center justify-between gap-2">
					<Label for="rp-amount">{mp.amount}</Label>
					{#if debt > 0}
						<button
							type="button"
							class="text-xs font-medium text-primary hover:underline"
							onclick={payAll}
						>
							{mp.all} · {formatRupiah(String(debt))}
						</button>
					{/if}
				</div>
				<Input
					id="rp-amount"
					inputmode="numeric"
					bind:value={amount}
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
					{tooMuch ? mp.tooMuch : buyer ? mp.debtOf(formatRupiah(String(debt))) : ''}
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

			{#if sales.length > 1}
				<fieldset class="space-y-2 rounded-lg border p-3">
					<legend class="px-1 text-sm font-medium">{mp.allocations}</legend>
					<label class="flex items-center gap-2 text-sm">
						<input type="radio" bind:group={manual} value={false} class="accent-primary" />
						{mp.auto}
					</label>
					<label class="flex items-center gap-2 text-sm">
						<input type="radio" bind:group={manual} value={true} class="accent-primary" />
						{mp.manual}
					</label>
					{#if manual}
						<ul class="space-y-2 pt-1">
							{#each sales as s (s.id)}
								<li class="flex items-center gap-3">
									<label for="rpa-{s.id}" class="min-w-0 flex-1 text-sm">
										<span class="font-mono font-medium">{s.number}</span>
										<span
											class={cn(
												'block text-xs text-muted-foreground',
												s.due_date < today && 'text-destructive'
											)}
										>
											{formatDate(s.due_date, locale.current)} · {mp.debtOf(
												formatRupiah(s.owed_amount)
											)}
										</span>
									</label>
									<Input
										id="rpa-{s.id}"
										inputmode="numeric"
										bind:value={() => alloc[s.id] ?? '', (v) => (alloc[s.id] = v)}
										placeholder="0"
										class="w-32 text-right font-mono"
									/>
								</li>
							{/each}
						</ul>
						<p class={cn('text-xs', mismatch ? 'text-destructive' : 'text-muted-foreground')}>
							{mp.allocTotal(formatRupiah(String(allocSum)), formatRupiah(String(amountNum)))}
							{#if mismatch}{mp.mismatch}{/if}
						</p>
					{/if}
				</fieldset>
			{/if}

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
					disabled={busy ||
						!branchId ||
						!accountId ||
						!amountNum ||
						tooMuch ||
						(sales.length > 1 && mismatch)}
				>
					{mp.submit}
				</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>
