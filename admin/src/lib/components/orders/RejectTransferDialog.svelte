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
		onDone: (o: AdminOrder) => void;
		onStale: () => void;
	}

	let { open = $bindable(), order, onDone, onStale }: Props = $props();

	const m = $derived(t());
	const mr = $derived(m.orders.transfer);
	let reason = $state('');
	$effect(() => {
		if (open) reason = '';
	});

	const reject = createMutation(() => ({
		mutationFn: () => api.admin.orders.rejectTransfer(order.order_no, reason.trim()),
		onSuccess: (o) => {
			toast.success(mr.rejectDone);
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
		if (reason.trim()) reject.mutate();
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="sm:max-w-md">
		<form onsubmit={submit} class="space-y-4">
			<Dialog.Header>
				<Dialog.Title>{mr.rejectTitle}</Dialog.Title>
				<Dialog.Description>{mr.rejectText}</Dialog.Description>
			</Dialog.Header>
			<div class="space-y-1.5">
				<Label for="transfer-reason">{mr.rejectReason}</Label>
				<Textarea
					id="transfer-reason"
					bind:value={reason}
					rows={3}
					maxlength={300}
					required
					placeholder={mr.rejectPlaceholder}
				/>
			</div>
			<Dialog.Footer>
				<Button type="button" variant="outline" onclick={() => (open = false)}>
					{m.common.cancel}
				</Button>
				<Button type="submit" variant="destructive" disabled={reject.isPending || !reason.trim()}>
					{reject.isPending ? m.common.saving : mr.reject}
				</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>
