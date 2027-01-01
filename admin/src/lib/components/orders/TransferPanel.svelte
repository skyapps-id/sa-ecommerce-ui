<script lang="ts">
	import { PUBLIC_API_BASE_URL } from '$app/env/public';
	import BanknoteIcon from '@lucide/svelte/icons/banknote';
	import type { AdminOrder, BankTransfer, OrderPayment } from '@sa-ecommerce/api';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { formatDateTime, formatRupiah } from '@sa-ecommerce/ui/format.js';
	import ReceiveTransferDialog from './ReceiveTransferDialog.svelte';
	import RejectTransferDialog from './RejectTransferDialog.svelte';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import { may } from '#lib/session.svelte.js';

	interface Props {
		order: AdminOrder;
		payment: OrderPayment;
		transfer: BankTransfer;
		onDone: (o: AdminOrder) => void;
		/** Somebody else answered first. */
		onStale: () => void;
	}

	let { order, payment, transfer, onDone, onStale }: Props = $props();

	const mt = $derived(t().orders.transfer);
	const checking = $derived(transfer.status === 'submitted');
	const late = $derived(order.status !== 'PENDING_PAYMENT');
	const allowed = $derived(may('order.payment'));
	const text = $derived(
		late
			? { title: mt.lateTitle, help: mt.lateHelp }
			: checking
				? { title: mt.title, help: mt.help }
				: transfer.status === 'rejected'
					? { title: mt.rejectedTitle, help: mt.rejectedHelp(transfer.reject_reason) }
					: { title: mt.waitingTitle, help: mt.waitingHelp }
	);
	/** Only staff who may check transfers can open it; a new picture has a new address. */
	const proof = $derived(
		allowed && transfer.submitted_at
			? `${PUBLIC_API_BASE_URL.replace(/\/+$/, '')}/v1/admin/orders/${encodeURIComponent(order.order_no)}/transfer/proof?at=${encodeURIComponent(transfer.submitted_at)}`
			: ''
	);

	let receiveOpen = $state(false);
	let rejectOpen = $state(false);
</script>

<section
	class="rounded-xl border p-4 {checking ? 'border-amber-500/40 bg-amber-500/10' : 'bg-card'}"
	aria-labelledby="transfer-title"
>
	<div class="flex flex-col gap-4 sm:flex-row">
		{#if proof}
			<a
				href={proof}
				target="_blank"
				rel="noopener"
				aria-label={mt.openProof}
				class="h-44 shrink-0 overflow-hidden rounded-lg border bg-card focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:h-40 sm:w-32"
			>
				<img src={proof} alt={mt.proof} class="size-full object-contain sm:object-cover" />
			</a>
		{/if}
		<div class="min-w-0 flex-1 space-y-3">
			<div class="flex min-w-0 gap-3">
				<BanknoteIcon
					class="mt-0.5 size-5 shrink-0 {checking
						? 'text-amber-700 dark:text-amber-400'
						: 'text-muted-foreground'}"
					aria-hidden="true"
				/>
				<div class="min-w-0">
					<h2 id="transfer-title" class="font-medium">{text.title}</h2>
					<p class="mt-0.5 text-sm wrap-break-word text-muted-foreground">{text.help}</p>
				</div>
			</div>
			<div class="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
				<dl class="flex flex-wrap gap-x-8 gap-y-3 text-sm">
					<div>
						<dt class="text-muted-foreground">{mt.amount}</dt>
						<dd class="text-xl font-semibold tabular-nums">{formatRupiah(payment.amount)}</dd>
					</div>
					<div>
						<dt class="text-muted-foreground">{mt.to}</dt>
						<dd class="font-medium">
							{transfer.bank_name} <span class="font-mono">{transfer.account_number}</span>
						</dd>
						<dd class="text-muted-foreground">{transfer.account_holder}</dd>
					</div>
					{#if transfer.sender_name}
						<div>
							<dt class="text-muted-foreground">{mt.sender}</dt>
							<dd class="font-medium wrap-break-word">{transfer.sender_name}</dd>
						</div>
					{/if}
					{#if transfer.submitted_at}
						<div>
							<dt class="text-muted-foreground">{mt.sentAt}</dt>
							<dd>{formatDateTime(transfer.submitted_at, locale.current)}</dd>
						</div>
					{/if}
				</dl>
				{#if allowed}
					<div class="flex shrink-0 gap-2 max-sm:w-full max-sm:*:flex-1">
						{#if order.next_actions.includes('reject_transfer')}
							<Button variant="outline" onclick={() => (rejectOpen = true)}>{mt.reject}</Button>
						{/if}
						<Button variant={checking ? 'default' : 'outline'} onclick={() => (receiveOpen = true)}>
							{mt.receive}
						</Button>
					</div>
				{/if}
			</div>
		</div>
	</div>
</section>

<ReceiveTransferDialog bind:open={receiveOpen} {order} {payment} {transfer} {onDone} {onStale} />
<RejectTransferDialog bind:open={rejectOpen} {order} {onDone} {onStale} />
