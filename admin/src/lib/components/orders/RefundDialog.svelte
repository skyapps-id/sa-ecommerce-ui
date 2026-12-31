<script lang="ts">
	import { createMutation, useQueryClient } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import type { AdminOrder, RefundDoneInput } from '@sa-ecommerce/api';
	import * as Dialog from '@sa-ecommerce/ui/components/ui/dialog/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { Label } from '@sa-ecommerce/ui/components/ui/label/index.js';
	import AccountSelect from '#lib/components/finance/AccountSelect.svelte';
	import { api, errorMessage } from '@sa-ecommerce/ui/api.js';
	import { formatRupiah } from '@sa-ecommerce/ui/format.js';
	import { moneyInput } from '#lib/purchasing.js';
	import { nativeSelect } from '#lib/stock.js';
	import { t } from '#lib/i18n/locale.svelte.js';

	interface Props {
		open: boolean;
		order: AdminOrder;
		onDone: (o: AdminOrder) => void;
	}

	let { open = $bindable(), order, onDone }: Props = $props();

	const queryClient = useQueryClient();
	const m = $derived(t());
	const mo = $derived(m.orders);
	const mr = $derived(m.finance.refund);

	const suggested = $derived(order.money?.suggested ?? order.total);
	const held = $derived(
		order.money ? String(Number(order.money.paid) - Number(order.money.refunded)) : order.total
	);

	/** Without a bank account of the shopper only the gateway can give it back. */
	const payable = $derived(order.refund?.status === 'ready');
	const target = $derived(order.refund?.account);

	let via = $state<RefundDoneInput['via']>('account');
	let amount = $state('');
	let accountId = $state('');
	let note = $state('');
	let wasOpen = false;
	$effect(() => {
		if (open && !wasOpen) {
			via = payable ? 'account' : 'gateway';
			amount = suggested;
			accountId = '';
			note = '';
		}
		wasOpen = open;
	});
	const ready = $derived(Number(moneyInput(amount)) > 0 && (via === 'gateway' || !!accountId));

	const done = createMutation(() => ({
		mutationFn: () => {
			const input: RefundDoneInput = { via, amount: moneyInput(amount), note: note.trim() };
			if (via === 'account') input.cash_account_id = accountId;
			return api.admin.orders.refundDone(order.order_no, input);
		},
		onSuccess: (o) => {
			toast.success(mo.done.refund_done);
			void queryClient.invalidateQueries({ queryKey: ['finance'] });
			void queryClient.invalidateQueries({ queryKey: ['cash'] });
			open = false;
			onDone(o);
		},
		onError: (e) => toast.error(errorMessage(e))
	}));

	function submit(event: SubmitEvent) {
		event.preventDefault();
		if (ready) done.mutate();
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="sm:max-w-md">
		<form onsubmit={submit} class="space-y-4">
			<Dialog.Header>
				<Dialog.Title>{mo.refundTitle}</Dialog.Title>
				<Dialog.Description>
					{mo.refundText(formatRupiah(moneyInput(amount) || '0'))}
				</Dialog.Description>
			</Dialog.Header>
			{#if order.money?.gateway_refund}
				<div class="space-y-1.5">
					<Label for="refund-via">{mr.via}</Label>
					<select id="refund-via" bind:value={via} class="{nativeSelect} w-full">
						<option value="account" disabled={!payable}>{mr.account}</option>
						<option value="gateway">{mr.gateway}</option>
					</select>
					{#if via === 'gateway'}
						<p class="text-xs text-muted-foreground">{mr.gatewayHint}</p>
					{/if}
				</div>
			{/if}
			{#if via === 'account' && target}
				<div class="rounded-lg border bg-muted/50 px-3 py-2 text-sm">
					<p class="text-xs text-muted-foreground">{m.refunds.account}</p>
					<p class="font-medium">
						{target.bank_name} <span class="font-mono">{target.account_number}</span>
					</p>
					<p>{target.account_holder}</p>
				</div>
			{/if}
			{#if via === 'account'}
				<AccountSelect id="refund-account" label={mr.from} bind:value={accountId} />
			{/if}
			<div class="space-y-1.5">
				<Label for="refund-amount">{mr.amount}</Label>
				<Input
					id="refund-amount"
					inputmode="numeric"
					bind:value={amount}
					required
					class="text-right tabular-nums"
					aria-invalid={!moneyInput(amount) || Number(moneyInput(amount)) > Number(held)}
					aria-describedby="refund-held"
				/>
				<p id="refund-held" class="text-xs text-muted-foreground">{mr.held(formatRupiah(held))}</p>
			</div>
			<div class="space-y-1.5">
				<Label for="refund-note">{mo.refundNote}</Label>
				<Input
					id="refund-note"
					bind:value={note}
					maxlength={300}
					placeholder={mo.refundNotePlaceholder}
				/>
			</div>
			<Dialog.Footer>
				<Button type="button" variant="outline" onclick={() => (open = false)}>
					{m.common.cancel}
				</Button>
				<Button type="submit" disabled={done.isPending || !ready}>
					{done.isPending ? m.common.saving : mo.actions.refund_done}
				</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>
