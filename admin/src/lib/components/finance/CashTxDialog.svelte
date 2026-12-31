<script lang="ts">
	import { untrack } from 'svelte';
	import { createQuery, useQueryClient } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import type { CashTransactionInput, CashTxType } from '@sa-ecommerce/api';
	import * as Dialog from '@sa-ecommerce/ui/components/ui/dialog/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { Label } from '@sa-ecommerce/ui/components/ui/label/index.js';
	import { Textarea } from '@sa-ecommerce/ui/components/ui/textarea/index.js';
	import AccountSelect from './AccountSelect.svelte';
	import LedgerAccountSelect from '#lib/components/ledger/LedgerAccountSelect.svelte';
	import BranchSelect from '#lib/components/BranchSelect.svelte';
	import { branch } from '@sa-ecommerce/ui/branch.svelte.js';
	import { useBranches } from '#lib/branches.svelte.js';
	import { forCompany } from '#lib/session.svelte.js';
	import { api, errorMessage, fieldErrors } from '@sa-ecommerce/ui/api.js';
	import { signedMoneyInput } from '#lib/finance.js';
	import { formatRupiah } from '@sa-ecommerce/ui/format.js';
	import { clientId, moneyInput } from '#lib/purchasing.js';
	import { nativeSelect, todayJakarta } from '#lib/stock.js';
	import { t } from '#lib/i18n/locale.svelte.js';

	/** Null keeps the dialog closed. */
	let { type = $bindable() }: { type: CashTxType | null } = $props();

	const queryClient = useQueryClient();
	const m = $derived(t());
	const mf = $derived(m.finance);
	const mx = $derived(mf.tx);

	let kind = $state<CashTxType>('expense');
	let date = $state(todayJakarta());
	let accountId = $state('');
	let toId = $state('');
	let categoryId = $state('');
	let ledgerId = $state('');
	let amount = $state('');
	let counted = $state('');
	let payee = $state('');
	let description = $state('');
	let errors = $state<Record<string, string>>({});
	let busy = $state(false);
	// One id per opening, so a double submit records one transaction.
	let requestId = '';
	let branchId = $state('');

	$effect(() => {
		if (!type) return;
		kind = type;
		requestId = clientId();
		date = todayJakarta();
		accountId = '';
		toId = '';
		categoryId = '';
		ledgerId = '';
		branchId = untrack(() => (forCompany() ? branch.id : branches.current));
		amount = '';
		counted = '';
		payee = '';
		description = '';
		errors = {};
	});

	const categoriesQ = createQuery(() => ({
		queryKey: ['finance', 'categories', { active: true }],
		queryFn: () => api.admin.finance.categories.list({ active: true }),
		enabled: type === 'expense'
	}));
	const ledgerQ = createQuery(() => ({
		queryKey: ['finance', 'transaction-accounts'],
		queryFn: () => api.admin.finance.transactions.accounts(),
		enabled: type === 'account_out' || type === 'account_in'
	}));
	const branches = useBranches();
	const accountsQ = createQuery(() => ({
		queryKey: ['cash', 'accounts', 'active'],
		queryFn: () => api.admin.cash.list({ active: true }),
		enabled: !!type
	}));
	const account = $derived(accountsQ.data?.find((a) => a.id === accountId));
	const countedValue = $derived(signedMoneyInput(counted));
	const difference = $derived(
		account && countedValue ? Number(countedValue) - Number(account.balance) : null
	);

	const isTransfer = $derived(kind === 'transfer');
	/** Money of a shared account is for a branch, or for the company itself. */
	const askBranch = $derived(branches.known && !!account && !account.branch_id && !isTransfer);
	const isAdjustment = $derived(kind === 'adjustment');
	const toLedger = $derived(kind === 'account_out' || kind === 'account_in');
	const moneyIn = $derived(
		kind === 'other_income' || kind === 'capital_in' || kind === 'account_in'
	);
	const hasPayee = $derived(kind === 'expense' || kind === 'other_income' || toLedger);
	const ready = $derived(
		!!accountId &&
			(isAdjustment
				? difference !== null && difference !== 0 && !!description.trim()
				: Number(moneyInput(amount)) > 0) &&
			(!isTransfer || !!toId) &&
			(kind !== 'expense' || !!categoryId) &&
			(!toLedger || !!ledgerId)
	);

	async function submit(e: SubmitEvent) {
		e.preventDefault();
		if (!ready) return;
		busy = true;
		errors = {};
		try {
			const input: CashTransactionInput = {
				client_id: requestId,
				type: kind,
				business_date: date,
				cash_account_id: accountId,
				description: description.trim()
			};
			if (isAdjustment) input.counted_balance = countedValue;
			else input.amount = moneyInput(amount);
			if (isTransfer) input.to_cash_account_id = toId;
			if (kind === 'expense') input.expense_category_id = categoryId;
			if (toLedger) input.ledger_account_id = ledgerId;
			if (askBranch && branchId) input.branch_id = branchId;
			if (hasPayee) input.payee = payee.trim();
			await api.admin.finance.transactions.create(input);
			toast.success(mx.posted);
			void queryClient.invalidateQueries({ queryKey: ['finance'] });
			void queryClient.invalidateQueries({ queryKey: ['cash'] });
			type = null;
		} catch (err) {
			errors = fieldErrors(err);
			toast.error(errorMessage(err));
		} finally {
			busy = false;
		}
	}
</script>

<Dialog.Root open={!!type} onOpenChange={(v) => !v && (type = null)}>
	<Dialog.Content class="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
		<Dialog.Header>
			<Dialog.Title>{mx.types[kind]}</Dialog.Title>
			<Dialog.Description>{mx.hints[kind]}</Dialog.Description>
		</Dialog.Header>
		<form class="space-y-4" onsubmit={submit}>
			<div class="grid gap-x-4 gap-y-3 sm:grid-cols-2">
				<div class="space-y-1.5">
					<Label for="tx-date">{mf.date}</Label>
					<Input
						id="tx-date"
						type="date"
						bind:value={date}
						max={todayJakarta()}
						required
						aria-invalid={!!errors.business_date}
					/>
				</div>
				<AccountSelect
					id="tx-account"
					label={isAdjustment ? mf.account : moneyIn ? mx.toAccount : mx.fromAccount}
					bind:value={accountId}
					prefer="cash"
					invalid={!!errors.cash_account_id}
				/>
				{#if isTransfer}
					<AccountSelect
						id="tx-to"
						label={mx.toAccount}
						bind:value={toId}
						exclude={accountId}
						invalid={!!errors.to_cash_account_id}
					/>
				{/if}
				{#if kind === 'expense'}
					<div class="space-y-1.5">
						<Label for="tx-category">{mx.category}</Label>
						<select
							id="tx-category"
							bind:value={categoryId}
							required
							class="{nativeSelect} w-full"
							aria-invalid={!!errors.expense_category_id}
						>
							<option value="" disabled>{mx.chooseCategory}</option>
							{#each categoriesQ.data ?? [] as c (c.id)}
								<option value={c.id}>{c.name}</option>
							{/each}
						</select>
					</div>
				{/if}
				{#if toLedger}
					<div class="space-y-1.5">
						<Label for="tx-ledger">{mx.ledgerAccount}</Label>
						<LedgerAccountSelect
							id="tx-ledger"
							bind:value={ledgerId}
							accounts={ledgerQ.data ?? []}
							disabled={ledgerQ.isPending}
							invalid={!!errors.ledger_account_id}
						/>
					</div>
				{/if}
				{#if isAdjustment}
					<div class="space-y-1.5 sm:col-span-2">
						<Label for="tx-counted">{mx.counted}</Label>
						<Input
							id="tx-counted"
							inputmode={account?.type === 'cash' ? 'numeric' : 'text'}
							bind:value={counted}
							required
							placeholder="0"
							class="text-right tabular-nums"
							aria-invalid={!!errors.counted_balance}
							aria-describedby="tx-counted-hint"
						/>
						<p
							id="tx-counted-hint"
							class="flex flex-wrap justify-between gap-x-4 text-xs text-muted-foreground"
							aria-live="polite"
						>
							<span>{account ? mx.recorded(formatRupiah(account.balance)) : ''}</span>
							<span class="font-medium text-foreground">
								{difference !== null ? mx.difference(formatRupiah(String(difference))) : ''}
							</span>
						</p>
					</div>
				{:else}
					<div class="space-y-1.5">
						<Label for="tx-amount">{mf.amount}</Label>
						<Input
							id="tx-amount"
							inputmode="numeric"
							bind:value={amount}
							required
							placeholder="0"
							class="text-right tabular-nums"
							aria-invalid={!!errors.amount || (!!amount.trim() && !moneyInput(amount))}
						/>
					</div>
				{/if}
				{#if askBranch}
					<BranchSelect
						id="tx-branch"
						bind:value={branchId}
						label={m.branches.txFor}
						company={forCompany() ? m.branches.company : undefined}
						help={m.branches.txForHelp}
						class="sm:col-span-2"
					/>
				{/if}
				{#if hasPayee}
					<div class="space-y-1.5 sm:col-span-2">
						<Label for="tx-payee">{moneyIn ? mx.payer : mx.payee}</Label>
						<Input id="tx-payee" bind:value={payee} maxlength={150} />
					</div>
				{/if}
				<div class="space-y-1.5 sm:col-span-2">
					<Label for="tx-description">{mx.detail}</Label>
					<Textarea
						id="tx-description"
						bind:value={description}
						rows={2}
						maxlength={500}
						required={isAdjustment}
						aria-invalid={!!errors.description}
					/>
				</div>
			</div>
			<Dialog.Footer>
				<Button type="button" variant="outline" onclick={() => (type = null)}>
					{m.common.cancel}
				</Button>
				<Button type="submit" disabled={busy || !ready}>{mx.post}</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>
