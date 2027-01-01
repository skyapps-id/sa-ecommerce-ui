<script lang="ts">
	import { createMutation, useQueryClient } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import {
		compareMoney,
		subtractMoney,
		type AdminOrder,
		type BankTransfer,
		type OrderPayment
	} from '@sa-ecommerce/api';
	import * as Dialog from '@sa-ecommerce/ui/components/ui/dialog/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { Label } from '@sa-ecommerce/ui/components/ui/label/index.js';
	import { api, errorMessage } from '@sa-ecommerce/ui/api.js';
	import { formatRupiah } from '@sa-ecommerce/ui/format.js';
	import { moneyInput } from '#lib/purchasing.js';
	import { t } from '#lib/i18n/locale.svelte.js';

	interface Props {
		open: boolean;
		order: AdminOrder;
		payment: OrderPayment;
		transfer: BankTransfer;
		onDone: (o: AdminOrder) => void;
		onStale: () => void;
	}

	let { open = $bindable(), order, payment, transfer, onDone, onStale }: Props = $props();

	const m = $derived(t());
	const mt = $derived(m.orders.transfer);
	const queryClient = useQueryClient();

	let amount = $state('');
	$effect(() => {
		if (open) amount = formatRupiah(payment.amount).replace(/[^\d.]/g, '');
	});

	const value = $derived(moneyInput(amount));
	const compared = $derived(value ? compareMoney(value, payment.amount) : 0);
	const hint = $derived(
		compared === 0
			? mt.same
			: compared < 0
				? mt.less(formatRupiah(subtractMoney(payment.amount, value)))
				: mt.more(formatRupiah(subtractMoney(value, payment.amount)))
	);

	const receive = createMutation(() => ({
		mutationFn: () =>
			api.admin.orders.receiveTransfer(order.order_no, compared === 0 ? undefined : value),
		onSuccess: (o) => {
			toast.success(o.status === 'PAID' ? mt.receiveDone : mt.receiveLate);
			void queryClient.invalidateQueries({ queryKey: ['cash'] });
			void queryClient.invalidateQueries({ queryKey: ['finance'] });
			open = false;
			onDone(o);
		},
		onError: (e) => {
			toast.error(errorMessage(e));
			onStale();
		}
	}));

	function submit(event: SubmitEvent) {
		event.preventDefault();
		if (Number(value) > 0) receive.mutate();
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="sm:max-w-md">
		<form onsubmit={submit} class="space-y-4">
			<Dialog.Header>
				<Dialog.Title>{mt.receiveTitle}</Dialog.Title>
				<Dialog.Description>
					{mt.receiveText(`${transfer.bank_name} ${transfer.account_number}`)}
				</Dialog.Description>
			</Dialog.Header>
			<div class="space-y-1.5">
				<Label for="transfer-amount">{mt.receivedAmount}</Label>
				<Input
					id="transfer-amount"
					inputmode="numeric"
					bind:value={amount}
					required
					class="text-right tabular-nums"
					aria-invalid={!(Number(value) > 0)}
					aria-describedby="transfer-hint"
				/>
				<p
					id="transfer-hint"
					aria-live="polite"
					class="text-xs {compared === 0 ? 'text-muted-foreground' : 'text-warning-text'}"
				>
					{value ? hint : ''}
				</p>
			</div>
			<Dialog.Footer>
				<Button type="button" variant="outline" onclick={() => (open = false)}>
					{m.common.cancel}
				</Button>
				<Button type="submit" disabled={receive.isPending || !(Number(value) > 0)}>
					{receive.isPending ? m.common.saving : mt.receive}
				</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>
