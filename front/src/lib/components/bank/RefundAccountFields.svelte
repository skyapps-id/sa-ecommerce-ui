<script lang="ts">
	import type { Bank, BankAccount } from '@sa-ecommerce/api';
	import { OTHER_ACCOUNT, maskNumber } from '#lib/bank.js';
	import type { FieldErrors } from '#lib/forms.js';
	import { t } from '#lib/i18n/page.js';
	import BankFields from './BankFields.svelte';

	interface Props {
		banks: Bank[];
		/** Saved with the customer, the default first. */
		accounts: BankAccount[];
		guest: boolean;
		errors?: FieldErrors;
	}

	let { banks, accounts, guest, errors }: Props = $props();

	const m = $derived(t().banks);
	let picked = $state('');
	const choice = $derived(picked || accounts[0]?.id || OTHER_ACCOUNT);
</script>

<fieldset class="space-y-3">
	<legend class="mb-2 text-sm font-medium">{m.choice}</legend>
	{#if accounts.length > 0}
		<div class="divide-y overflow-hidden rounded-xl border">
			{#each accounts as a (a.id)}
				<label
					class="flex min-h-14 cursor-pointer items-center gap-3 px-4 py-2.5 text-sm has-checked:bg-secondary/60"
				>
					<input
						type="radio"
						name="bank_account_id"
						value={a.id}
						checked={choice === a.id}
						onchange={() => (picked = a.id)}
						class="size-4 shrink-0 accent-primary"
					/>
					<span class="min-w-0">
						<span class="block font-semibold">
							{a.bank_name}
							<span class="font-normal tabular-nums">{maskNumber(a.account_number)}</span>
						</span>
						<span class="block truncate text-muted-foreground">{a.account_holder}</span>
					</span>
				</label>
			{/each}
			<label
				class="flex min-h-12 cursor-pointer items-center gap-3 px-4 py-2.5 text-sm has-checked:bg-secondary/60"
			>
				<input
					type="radio"
					name="bank_account_id"
					value={OTHER_ACCOUNT}
					checked={choice === OTHER_ACCOUNT}
					onchange={() => (picked = OTHER_ACCOUNT)}
					class="size-4 shrink-0 accent-primary"
				/>
				{m.other}
			</label>
		</div>
	{/if}
	{#if choice === OTHER_ACCOUNT}
		<BankFields {banks} {errors} />
		{#if !guest}
			<label class="flex min-h-11 cursor-pointer items-center gap-3 text-sm sm:min-h-9">
				<input type="checkbox" name="save_account" checked class="size-4 shrink-0 accent-primary" />
				{m.remember}
			</label>
		{/if}
	{/if}
</fieldset>
