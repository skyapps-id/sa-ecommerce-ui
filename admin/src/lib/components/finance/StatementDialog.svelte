<script lang="ts">
	import { toast } from 'svelte-sonner';
	import type { BankReconciliation } from '@sa-ecommerce/api';
	import * as Dialog from '@sa-ecommerce/ui/components/ui/dialog/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { Label } from '@sa-ecommerce/ui/components/ui/label/index.js';
	import AccountSelect from './AccountSelect.svelte';
	import { api, errorMessage, fieldErrors } from '@sa-ecommerce/ui/api.js';
	import { signedMoneyInput } from '#lib/finance.js';
	import { todayJakarta } from '#lib/stock.js';
	import { t } from '#lib/i18n/locale.svelte.js';

	interface Props {
		open: boolean;
		/** The draft to change; without it a new one is started. */
		editing?: BankReconciliation;
		onsaved: (r: BankReconciliation) => void;
	}
	let { open = $bindable(), editing, onsaved }: Props = $props();
	const m = $derived(t());
	const mf = $derived(m.finance);
	const mr = $derived(mf.rec);

	let accountId = $state('');
	let date = $state('');
	let balance = $state('');
	let notes = $state('');
	let errors = $state<Record<string, string>>({});
	let busy = $state(false);

	let wasOpen = false;
	$effect(() => {
		if (open && !wasOpen) {
			accountId = '';
			date = editing?.statement_date ?? todayJakarta();
			balance = editing?.statement_balance ?? '';
			notes = editing?.notes ?? '';
			errors = {};
		}
		wasOpen = open;
	});
	const value = $derived(signedMoneyInput(balance));

	async function submit(e: SubmitEvent) {
		e.preventDefault();
		busy = true;
		errors = {};
		try {
			const input = { statement_date: date, statement_balance: value, notes: notes.trim() };
			const saved = editing
				? await api.admin.finance.reconciliations.update(editing.id, input)
				: await api.admin.finance.reconciliations.create({ ...input, cash_account_id: accountId });
			open = false;
			onsaved(saved);
		} catch (err) {
			errors = fieldErrors(err);
			toast.error(errorMessage(err));
		} finally {
			busy = false;
		}
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="sm:max-w-md">
		<Dialog.Header>
			<Dialog.Title>{editing ? editing.number : mr.startTitle}</Dialog.Title>
			{#if !editing}<Dialog.Description>{mr.onlyBanks}</Dialog.Description>{/if}
		</Dialog.Header>
		<form class="space-y-3" onsubmit={submit}>
			{#if !editing}
				<AccountSelect
					id="rec-account"
					label={mf.account}
					bind:value={accountId}
					noCash
					invalid={!!errors.cash_account_id}
				/>
			{/if}
			<div class="grid gap-x-4 gap-y-3 sm:grid-cols-2">
				<div class="space-y-1.5">
					<Label for="rec-date">{mr.statementDate}</Label>
					<Input
						id="rec-date"
						type="date"
						bind:value={date}
						max={todayJakarta()}
						required
						aria-invalid={!!errors.statement_date}
					/>
				</div>
				<div class="space-y-1.5">
					<Label for="rec-balance">{mr.statementBalance}</Label>
					<Input
						id="rec-balance"
						bind:value={balance}
						required
						placeholder="0"
						class="text-right tabular-nums"
						aria-invalid={!!errors.statement_balance || (!!balance.trim() && !value)}
					/>
				</div>
			</div>
			<div class="space-y-1.5">
				<Label for="rec-notes">{mf.notes}</Label>
				<Input id="rec-notes" bind:value={notes} maxlength={500} />
			</div>
			<Dialog.Footer>
				<Button type="button" variant="outline" onclick={() => (open = false)}>
					{m.common.cancel}
				</Button>
				<Button type="submit" disabled={busy || !value || (!editing && !accountId)}>
					{editing ? m.common.save : mr.begin}
				</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>
