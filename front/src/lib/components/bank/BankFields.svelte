<script lang="ts">
	import type { Bank, BankAccount } from '@sa-ecommerce/api';
	import ChevronDown from '@lucide/svelte/icons/chevron-down';
	import FormField from '#lib/components/form/FormField.svelte';
	import { fieldText, type FieldErrors } from '#lib/forms.js';
	import { t } from '#lib/i18n/page.js';

	interface Props {
		banks: Bank[];
		/** The account being changed. */
		account?: BankAccount | null;
		errors?: FieldErrors;
	}

	let { banks, account = null, errors = {} }: Props = $props();

	const uid = $props.id();
	const m = $derived(t().banks);
	const err = (field: string) =>
		errors[field] ? fieldText(field, errors[field], t().auth.errors) : undefined;
</script>

<div class="grid gap-4 sm:grid-cols-2">
	<div class="space-y-1.5">
		<label for="{uid}-bank" class="block text-sm font-medium">{m.bank}</label>
		<div class="relative">
			<select
				id="{uid}-bank"
				name="bank_code"
				required
				value={account?.bank_code ?? ''}
				aria-invalid={err('bank_code') ? true : undefined}
				aria-describedby={err('bank_code') ? `${uid}-bank-error` : undefined}
				class="h-11 w-full cursor-pointer appearance-none rounded-lg border border-input bg-card pr-10 pl-3 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive md:h-10 md:text-sm"
			>
				<option value="" disabled>{m.choose}</option>
				{#each banks as b (b.code)}<option value={b.code}>{b.name}</option>{/each}
			</select>
			<ChevronDown
				class="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground"
				aria-hidden="true"
			/>
		</div>
		{#if err('bank_code')}
			<p id="{uid}-bank-error" class="text-sm text-destructive">{err('bank_code')}</p>
		{/if}
	</div>
	<FormField
		id="{uid}-number"
		name="account_number"
		label={m.number}
		value={account?.account_number ?? ''}
		error={err('account_number')}
		inputmode="numeric"
		autocomplete="off"
		maxlength={30}
		required
	/>
	<div class="sm:col-span-2">
		<FormField
			id="{uid}-holder"
			name="account_holder"
			label={m.holder}
			value={account?.account_holder ?? ''}
			hint={m.holderHint}
			error={err('account_holder')}
			autocomplete="off"
			maxlength={100}
			required
		/>
	</div>
</div>
