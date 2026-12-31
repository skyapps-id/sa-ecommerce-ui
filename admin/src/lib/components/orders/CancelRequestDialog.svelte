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
		mode: 'approve' | 'reject';
		onDone: (o: AdminOrder) => void;
		/** The request was answered elsewhere, or the order moved on. */
		onStale: () => void;
	}

	let { open = $bindable(), order, mode, onDone, onStale }: Props = $props();

	const m = $derived(t());
	const mo = $derived(m.orders);
	const mr = $derived(mo.cancelRequest);

	let restock = $state(true);
	let reason = $state('');
	let touched = $state(false);

	$effect(() => {
		if (!open) return;
		restock = true;
		reason = '';
		touched = false;
	});

	const missing = $derived(touched && !reason.trim());

	const answer = createMutation(() => ({
		mutationFn: () =>
			mode === 'approve'
				? api.admin.orders.approveCancel(order.order_no, restock)
				: api.admin.orders.rejectCancel(order.order_no, reason.trim()),
		onSuccess: (o) => {
			toast.success(mode === 'approve' ? mr.approved : mr.rejected);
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
		touched = true;
		if (mode === 'approve' || reason.trim()) answer.mutate();
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="sm:max-w-md">
		<form onsubmit={submit} class="space-y-4" novalidate>
			<Dialog.Header>
				<Dialog.Title>{mode === 'approve' ? mr.approveTitle : mr.rejectTitle}</Dialog.Title>
				<Dialog.Description>
					{mode === 'approve' ? mr.approveText : mr.rejectText}
				</Dialog.Description>
			</Dialog.Header>

			{#if mode === 'approve'}
				<div class="flex items-start justify-between gap-4 rounded-lg border p-3">
					<div>
						<Label for="request-restock">{mo.restock}</Label>
						<p class="mt-0.5 text-xs text-muted-foreground">{mo.restockHelp}</p>
					</div>
					<Switch id="request-restock" bind:checked={restock} />
				</div>
			{:else}
				<div class="space-y-1.5">
					<Label for="reject-reason">{mr.rejectReason}</Label>
					<Textarea
						id="reject-reason"
						bind:value={reason}
						rows={3}
						maxlength={300}
						placeholder={mr.rejectReasonPlaceholder}
						aria-invalid={missing}
						aria-describedby="reject-reason-help"
						onblur={() => (touched = true)}
					/>
					<p
						id="reject-reason-help"
						class="text-xs {missing ? 'text-destructive' : 'text-muted-foreground'}"
					>
						{missing ? mr.rejectReasonRequired : mr.rejectReasonHelp}
					</p>
				</div>
			{/if}

			<Dialog.Footer>
				<Button type="button" variant="outline" onclick={() => (open = false)}>{mr.back}</Button>
				<Button type="submit" variant="destructive" disabled={answer.isPending}>
					{answer.isPending ? m.common.saving : mode === 'approve' ? mr.approve : mr.rejectConfirm}
				</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>
