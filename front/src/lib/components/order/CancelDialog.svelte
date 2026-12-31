<script lang="ts">
	import { enhance } from '$app/forms';
	import { invalidate } from '$app/navigation';
	import type { Bank, BankAccount, Order } from '@sa-ecommerce/api';
	import LoaderCircle from '@lucide/svelte/icons/loader-circle';
	import RefundAccountFields from '#lib/components/bank/RefundAccountFields.svelte';
	import FormAlert from '#lib/components/form/FormAlert.svelte';
	import * as AlertDialog from '#lib/components/ui/alert-dialog/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import type { FormFailure } from '#lib/forms.js';
	import { t } from '#lib/i18n/page.js';

	interface Props {
		open: boolean;
		order: Order;
		banks: Bank[];
		accounts: BankAccount[];
		guest: boolean;
	}

	let { open = $bindable(), order, banks, accounts, guest }: Props = $props();

	const m = $derived(t().orders);
	const unpaid = $derived(order.status === 'PENDING_PAYMENT');
	/** To be paid at the door: no money has come in yet. */
	const owes = $derived(order.cod_due !== '0');
	/** Being packed: the store has to agree. */
	const asking = $derived(order.status === 'PROCESSING');
	const copy = $derived(
		unpaid
			? { title: m.cancelTitle, text: m.cancelText, submit: m.cancel, busy: m.cancelling }
			: asking
				? {
						title: m.askTitle,
						text: owes ? m.cod.askText : m.askText,
						submit: m.askSubmit,
						busy: m.asking
					}
				: {
						title: m.cancelTitle,
						text: owes ? m.cod.cancelText : m.cancelPaidText,
						submit: m.cancel,
						busy: m.cancelling
					}
	);
	const reasons = $derived(
		order.is_pickup
			? [m.reasons.items, m.reasons.mind, m.reasons.slow]
			: [m.reasons.address, m.reasons.items, m.reasons.mind, m.reasons.slow]
	);

	const siblings = $derived(unpaid ? (order.bill?.orders ?? []).map((o) => o.order_no) : []);

	/** A free order received nothing to give back. */
	const refunds = $derived(!unpaid && !owes && order.total !== '0');
	let failure = $state<FormFailure>({});
	let sending = $state(false);
	let picked = $state('');
	let other = $state('');
	const ready = $derived(unpaid || (picked === 'other' ? other.trim() !== '' : picked !== ''));

	$effect(() => {
		if (!open) return;
		picked = '';
		other = '';
		failure = {};
	});
</script>

<AlertDialog.Root
	bind:open={
		() => open,
		(v) => {
			if (!sending) open = v;
		}
	}
>
	<AlertDialog.Content class="max-h-[92dvh] overflow-y-auto sm:max-w-lg">
		<AlertDialog.Header>
			<AlertDialog.Title>{copy.title}</AlertDialog.Title>
			<AlertDialog.Description>
				{copy.text}
				{#if siblings.length}
					<strong class="font-semibold text-foreground">
						{m.bill.cancelAll(siblings.join(', '))}
					</strong>
				{/if}
			</AlertDialog.Description>
		</AlertDialog.Header>
		<form
			method="post"
			action="?/cancel"
			class="space-y-4"
			{@attach enhance(() => {
				sending = true;
				failure = {};
				return async ({ result, update }) => {
					if (result.type === 'failure') {
						// Paid in the meantime, perhaps: show the order as it is now.
						failure = result.data ?? {};
						await invalidate('app:order');
						sending = false;
						return;
					}
					await update();
					sending = false;
					open = false;
				};
			})}
		>
			{#if !Object.keys(failure.errors ?? {}).length}<FormAlert code={failure.code} />{/if}
			{#if !unpaid}
				<fieldset class="space-y-1">
					<legend class="mb-1 text-sm font-medium">{m.reasonLabel}</legend>
					{#each reasons as r (r)}
						{@render choice(r, r)}
					{/each}
					{@render choice('other', m.reasons.other)}
				</fieldset>
				{#if picked === 'other'}
					<textarea
						name="reason_other"
						bind:value={other}
						rows={3}
						maxlength={300}
						required
						aria-label={m.reasonOther}
						placeholder={m.reasonOther}
						class="w-full rounded-lg border bg-card px-3 py-2 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm"
					></textarea>
				{/if}
				{#if refunds}
					<div class="border-t pt-4">
						<RefundAccountFields {banks} {accounts} {guest} errors={failure.errors} />
					</div>
				{/if}
			{/if}
			<AlertDialog.Footer>
				<AlertDialog.Cancel disabled={sending}>{m.keep}</AlertDialog.Cancel>
				<Button
					type="submit"
					class="bg-destructive text-destructive-foreground hover:bg-destructive/90"
					disabled={sending || !ready}
				>
					{#if sending}<LoaderCircle class="animate-spin" aria-hidden="true" />{copy.busy}
					{:else}{copy.submit}{/if}
				</Button>
			</AlertDialog.Footer>
		</form>
	</AlertDialog.Content>
</AlertDialog.Root>

{#snippet choice(value: string, label: string)}
	<label class="flex min-h-11 cursor-pointer items-center gap-3 text-sm sm:min-h-9">
		<input
			type="radio"
			name="reason"
			{value}
			bind:group={picked}
			class="size-4 shrink-0 accent-primary"
		/>
		{label}
	</label>
{/snippet}
