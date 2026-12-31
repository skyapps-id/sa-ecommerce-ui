<script lang="ts">
	import { createMutation } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import type { AdminOrder } from '@sa-ecommerce/api';
	import * as Dialog from '@sa-ecommerce/ui/components/ui/dialog/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Label } from '@sa-ecommerce/ui/components/ui/label/index.js';
	import { Switch } from '@sa-ecommerce/ui/components/ui/switch/index.js';
	import { Textarea } from '@sa-ecommerce/ui/components/ui/textarea/index.js';
	import { api, errorMessage } from '@sa-ecommerce/ui/api.js';
	import { t } from '#lib/i18n/locale.svelte.js';

	interface Props {
		open: boolean;
		order: AdminOrder;
		onDone: (o: AdminOrder) => void;
	}

	let { open = $bindable(), order, onDone }: Props = $props();

	const m = $derived(t());
	const mo = $derived(m.orders);

	let reason = $state('');
	let restock = $state(true);
	let touched = $state(false);

	$effect(() => {
		if (!open) return;
		reason = '';
		restock = true;
		touched = false;
	});

	/** Its stock has been taken, so it can come back. */
	const taken = $derived(order.status !== 'PENDING_PAYMENT');
	const paid = $derived(taken && Number(order.cod_due) === 0);
	/** Still going, from the same checkout. */
	const siblings = $derived(
		(order.bill?.orders ?? [])
			.filter((o) => !['CANCELLED', 'EXPIRED'].includes(o.status))
			.map((o) => o.order_no)
			.join(', ')
	);
	const missing = $derived(touched && !reason.trim());

	const cancel = createMutation(() => ({
		mutationFn: () =>
			api.admin.orders.cancel(order.order_no, { reason: reason.trim(), restock: taken && restock }),
		onSuccess: (o) => {
			toast.success(mo.done.cancel);
			open = false;
			onDone(o);
		},
		onError: (e) => toast.error(errorMessage(e))
	}));

	function submit(event: SubmitEvent) {
		event.preventDefault();
		touched = true;
		if (reason.trim()) cancel.mutate();
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="sm:max-w-md">
		<form onsubmit={submit} class="space-y-4" novalidate>
			<Dialog.Header>
				<Dialog.Title>{mo.cancelTitle}</Dialog.Title>
				<Dialog.Description>
					{paid ? mo.cancelPaid : taken ? mo.cancelCod : mo.cancelUnpaid}
				</Dialog.Description>
			</Dialog.Header>

			{#if siblings}
				<p
					class={taken
						? 'text-sm text-muted-foreground'
						: 'rounded-lg bg-warning/10 px-3 py-2 text-sm text-warning-text'}
				>
					{(taken ? m.branches.cancelKeeps : m.branches.cancelSiblings)(siblings)}
				</p>
			{/if}

			<div class="space-y-1.5">
				<Label for="cancel-reason">{mo.cancelReason}</Label>
				<Textarea
					id="cancel-reason"
					bind:value={reason}
					rows={3}
					maxlength={300}
					placeholder={mo.cancelReasonPlaceholder}
					aria-invalid={missing}
					aria-describedby={missing ? 'cancel-reason-error' : undefined}
					onblur={() => (touched = true)}
				/>
				{#if missing}
					<p id="cancel-reason-error" class="text-xs text-destructive">
						{mo.cancelReasonRequired}
					</p>
				{/if}
			</div>

			{#if taken}
				<div class="flex items-start justify-between gap-4 rounded-lg border p-3">
					<div>
						<Label for="cancel-restock">{mo.restock}</Label>
						<p class="mt-0.5 text-xs text-muted-foreground">{mo.restockHelp}</p>
					</div>
					<Switch id="cancel-restock" bind:checked={restock} />
				</div>
			{/if}

			<Dialog.Footer>
				<Button type="button" variant="outline" onclick={() => (open = false)}>
					{mo.keep}
				</Button>
				<Button type="submit" variant="destructive" disabled={cancel.isPending}>
					{cancel.isPending ? m.common.saving : mo.cancelConfirm}
				</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>
