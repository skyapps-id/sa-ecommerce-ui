<script lang="ts">
	import { createMutation, createQuery } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import type { AdminOrder } from '@sa-ecommerce/api';
	import * as Dialog from '@sa-ecommerce/ui/components/ui/dialog/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { Label } from '@sa-ecommerce/ui/components/ui/label/index.js';
	import { api, errorMessage } from '@sa-ecommerce/ui/api.js';
	import { nativeSelect } from '#lib/stock.js';
	import { t } from '#lib/i18n/locale.svelte.js';

	interface Props {
		open: boolean;
		order: AdminOrder;
		onDone: (o: AdminOrder) => void;
	}

	let { open = $bindable(), order, onDone }: Props = $props();

	const m = $derived(t());
	const mr = $derived(m.refunds);
	const banksQ = createQuery(() => ({
		queryKey: ['banks'],
		queryFn: () => api.admin.orders.banks(),
		staleTime: Infinity,
		enabled: open
	}));

	let bank = $state('');
	let number = $state('');
	let holder = $state('');
	let wasOpen = false;
	$effect(() => {
		if (open && !wasOpen) {
			const a = order.refund?.account;
			bank = a?.bank_code ?? '';
			number = a?.account_number ?? '';
			holder = a?.account_holder ?? '';
		}
		wasOpen = open;
	});
	const badNumber = $derived(number !== '' && !/^[\d\s.-]{6,30}$/.test(number));
	const ready = $derived(!!bank && !!number && !badNumber && holder.trim().length > 1);

	const save = createMutation(() => ({
		mutationFn: () =>
			api.admin.orders.setRefundAccount(order.order_no, {
				bank_code: bank,
				account_number: number,
				account_holder: holder
			}),
		onSuccess: (o) => {
			toast.success(mr.saved);
			open = false;
			onDone(o);
		},
		onError: (e) => toast.error(errorMessage(e))
	}));

	function submit(event: SubmitEvent) {
		event.preventDefault();
		if (ready) save.mutate();
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="sm:max-w-md">
		<form onsubmit={submit} class="space-y-4">
			<Dialog.Header>
				<Dialog.Title>{mr.formTitle}</Dialog.Title>
				<Dialog.Description>{mr.formText}</Dialog.Description>
			</Dialog.Header>
			<div class="space-y-1.5">
				<Label for="refund-bank">{mr.bank}</Label>
				<select id="refund-bank" bind:value={bank} required class="{nativeSelect} w-full">
					<option value="" disabled>{mr.chooseBank}</option>
					{#each banksQ.data ?? [] as b (b.code)}<option value={b.code}>{b.name}</option>{/each}
				</select>
			</div>
			<div class="space-y-1.5">
				<Label for="refund-number">{mr.number}</Label>
				<Input
					id="refund-number"
					inputmode="numeric"
					autocomplete="off"
					bind:value={number}
					maxlength={30}
					required
					aria-invalid={badNumber}
				/>
			</div>
			<div class="space-y-1.5">
				<Label for="refund-holder">{mr.holder}</Label>
				<Input id="refund-holder" autocomplete="off" bind:value={holder} maxlength={100} required />
			</div>
			<Dialog.Footer>
				<Button type="button" variant="outline" onclick={() => (open = false)}>
					{m.common.cancel}
				</Button>
				<Button type="submit" disabled={save.isPending || !ready}>
					{save.isPending ? m.common.saving : m.common.save}
				</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>
