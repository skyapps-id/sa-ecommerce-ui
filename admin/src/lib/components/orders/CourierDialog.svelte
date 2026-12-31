<script lang="ts">
	import { createMutation } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import type { AdminOrder } from '@sa-ecommerce/api';
	import * as Dialog from '@sa-ecommerce/ui/components/ui/dialog/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Label } from '@sa-ecommerce/ui/components/ui/label/index.js';
	import { Textarea } from '@sa-ecommerce/ui/components/ui/textarea/index.js';
	import { api, errorMessage } from '@sa-ecommerce/ui/api.js';
	import { t } from '#lib/i18n/locale.svelte.js';

	interface Props {
		open: boolean;
		order: AdminOrder;
		/** book calls the provider's courier; cancel calls it off. */
		mode: 'book' | 'cancel';
		onDone: (o: AdminOrder) => void;
		/** It failed: the order now says why. */
		onFail: () => void;
	}

	let { open = $bindable(), order, mode, onDone, onFail }: Props = $props();

	const m = $derived(t());
	const mb = $derived(m.orders.booking);

	let reason = $state('');
	let touched = $state(false);

	$effect(() => {
		if (!open) return;
		reason = '';
		touched = false;
	});

	const missing = $derived(touched && !reason.trim());

	const send = createMutation(() => ({
		mutationFn: () =>
			mode === 'book'
				? api.admin.orders.bookCourier(order.order_no)
				: api.admin.orders.cancelCourier(order.order_no, reason.trim()),
		onSuccess: (o) => {
			toast.success(mode === 'book' ? mb.booked : mb.cancelled);
			open = false;
			onDone(o);
		},
		onError: (e) => {
			toast.error(errorMessage(e));
			open = false;
			onFail();
		}
	}));

	function submit(event: SubmitEvent) {
		event.preventDefault();
		touched = true;
		if (mode === 'book' || reason.trim()) send.mutate();
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="sm:max-w-md">
		<form onsubmit={submit} class="space-y-4" novalidate>
			<Dialog.Header>
				<Dialog.Title>{mode === 'book' ? mb.bookTitle : mb.cancelTitle}</Dialog.Title>
				<Dialog.Description>
					{mode === 'book' ? mb.bookText : mb.cancelText}
				</Dialog.Description>
			</Dialog.Header>

			{#if mode === 'book'}
				<dl class="space-y-1.5 rounded-lg border p-3 text-sm">
					<div class="flex justify-between gap-4">
						<dt class="text-muted-foreground">{m.orders.courier}</dt>
						<dd class="text-right font-medium">{order.courier_name} · {order.service_name}</dd>
					</div>
					{#if order.address}
						<div class="flex justify-between gap-4">
							<dt class="shrink-0 text-muted-foreground">{mb.to}</dt>
							<dd class="text-right">
								{order.address.recipient_name}, {order.address.district}, {order.address.city}
							</dd>
						</div>
					{/if}
				</dl>
			{:else}
				<div class="space-y-1.5">
					<Label for="courier-cancel-reason">{mb.reason}</Label>
					<Textarea
						id="courier-cancel-reason"
						bind:value={reason}
						maxlength={200}
						rows={3}
						placeholder={mb.reasonPlaceholder}
						aria-invalid={missing}
						aria-describedby={missing ? 'courier-cancel-error' : undefined}
					/>
					{#if missing}
						<p id="courier-cancel-error" class="text-xs text-destructive" role="alert">
							{mb.reasonRequired}
						</p>
					{/if}
				</div>
			{/if}

			<Dialog.Footer>
				<Button type="button" variant="outline" onclick={() => (open = false)}>
					{m.common.cancel}
				</Button>
				<Button
					type="submit"
					variant={mode === 'book' ? 'default' : 'destructive'}
					disabled={send.isPending}
				>
					{#if mode === 'book'}
						{send.isPending ? mb.booking : m.orders.actions.book_courier}
					{:else}
						{send.isPending ? m.common.saving : m.orders.actions.cancel_courier}
					{/if}
				</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>
