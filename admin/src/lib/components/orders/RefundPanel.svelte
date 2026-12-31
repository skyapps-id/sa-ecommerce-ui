<script lang="ts">
	import { toast } from 'svelte-sonner';
	import CopyIcon from '@lucide/svelte/icons/copy';
	import HourglassIcon from '@lucide/svelte/icons/hourglass';
	import LandmarkIcon from '@lucide/svelte/icons/landmark';
	import type { AdminOrder } from '@sa-ecommerce/api';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { formatRupiah } from '@sa-ecommerce/ui/format.js';
	import { t } from '#lib/i18n/locale.svelte.js';
	import RefundAccountDialog from './RefundAccountDialog.svelte';
	import RefundDialog from './RefundDialog.svelte';
	import RejectAccountDialog from './RejectAccountDialog.svelte';
	import { may } from '#lib/session.svelte.js';

	interface Props {
		order: AdminOrder;
		refund: NonNullable<AdminOrder['refund']>;
		onDone: (o: AdminOrder) => void;
	}

	let { order, refund, onDone }: Props = $props();

	const m = $derived(t());
	const mr = $derived(m.refunds);
	const ready = $derived(refund.status === 'ready');
	let accountOpen = $state(false);
	let rejectOpen = $state(false);
	let doneOpen = $state(false);

	async function copy(text: string) {
		try {
			await navigator.clipboard.writeText(text);
			toast.success(m.orders.copied);
		} catch {
			toast.error(text);
		}
	}
</script>

<section
	class="flex flex-col gap-4 rounded-xl border border-destructive/30 bg-destructive/5 p-4 lg:flex-row lg:items-center lg:justify-between"
	aria-labelledby="refund-panel"
>
	<div class="flex min-w-0 gap-3">
		{#if ready}
			<LandmarkIcon class="mt-0.5 size-5 shrink-0 text-destructive" aria-hidden="true" />
		{:else}
			<HourglassIcon class="mt-0.5 size-5 shrink-0 text-destructive" aria-hidden="true" />
		{/if}
		<div class="min-w-0">
			<h2 id="refund-panel" class="font-medium">
				{ready ? mr.readyTitle : mr.waitingTitle} · {formatRupiah(refund.amount)}
			</h2>
			{#if ready && refund.account}
				<p class="mt-1 flex flex-wrap items-center gap-x-1.5">
					<span class="font-medium">{refund.account.bank_name}</span>
					<span class="font-mono">{refund.account.account_number}</span>
					<Button
						variant="ghost"
						size="icon-sm"
						aria-label={mr.copyNumber}
						onclick={() => copy(refund.account!.account_number)}
					>
						<CopyIcon aria-hidden="true" />
					</Button>
					<span class="wrap-break-word">{refund.account.account_holder}</span>
				</p>
				<p class="text-sm text-muted-foreground">{mr.readyText(formatRupiah(refund.amount))}</p>
			{:else}
				{#if refund.account?.reject_reason}
					<p class="mt-1 text-sm wrap-break-word">
						{mr.rejectedText(refund.account.reject_reason)}
					</p>
				{/if}
				<p class="mt-0.5 text-sm text-muted-foreground">{mr.waitingText}</p>
			{/if}
		</div>
	</div>
	{#if may('order.refund')}
		<div class="flex shrink-0 flex-wrap gap-2 max-sm:*:flex-1">
			{#if ready}
				<Button variant="outline" onclick={() => (rejectOpen = true)}>{mr.reject}</Button>
			{/if}
			<Button variant="outline" onclick={() => (accountOpen = true)}>
				{ready ? mr.changeAccount : mr.setAccount}
			</Button>
			{#if ready || order.money?.gateway_refund}
				<Button onclick={() => (doneOpen = true)}>{mr.send}</Button>
			{/if}
		</div>
	{/if}
</section>

<RefundAccountDialog bind:open={accountOpen} {order} {onDone} />
<RejectAccountDialog bind:open={rejectOpen} {order} {onDone} />
<RefundDialog bind:open={doneOpen} {order} {onDone} />
