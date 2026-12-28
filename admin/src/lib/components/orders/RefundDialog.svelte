<script lang="ts">
	import { createMutation } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import type { AdminOrder } from '@sa-ecommerce/api';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import { api, errorMessage } from '#lib/api.js';
	import { formatRupiah } from '#lib/format.js';
	import { t } from '#lib/i18n/locale.svelte.js';

	interface Props {
		open: boolean;
		order: AdminOrder;
		onDone: (o: AdminOrder) => void;
	}

	let { open = $bindable(), order, onDone }: Props = $props();

	const m = $derived(t());
	const mo = $derived(m.orders);

	let note = $state('');
	$effect(() => {
		if (open) note = '';
	});

	const done = createMutation(() => ({
		mutationFn: () => api.admin.orders.refundDone(order.order_no, note.trim()),
		onSuccess: (o) => {
			toast.success(mo.done.refund_done);
			open = false;
			onDone(o);
		},
		onError: (e) => toast.error(errorMessage(e))
	}));

	function submit(event: SubmitEvent) {
		event.preventDefault();
		done.mutate();
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="sm:max-w-md">
		<form onsubmit={submit} class="space-y-4" novalidate>
			<Dialog.Header>
				<Dialog.Title>{mo.refundTitle}</Dialog.Title>
				<Dialog.Description>{mo.refundText(formatRupiah(order.total))}</Dialog.Description>
			</Dialog.Header>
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
				<Button type="submit" disabled={done.isPending}>
					{done.isPending ? m.common.saving : mo.actions.refund_done}
				</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>
