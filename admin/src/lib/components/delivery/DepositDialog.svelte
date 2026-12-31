<script lang="ts">
	import { createMutation } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import { parseRupiahInput, type Trip } from '@sa-ecommerce/api';
	import * as Dialog from '@sa-ecommerce/ui/components/ui/dialog/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { Label } from '@sa-ecommerce/ui/components/ui/label/index.js';
	import { Textarea } from '@sa-ecommerce/ui/components/ui/textarea/index.js';
	import AccountSelect from '#lib/components/finance/AccountSelect.svelte';
	import { api, errorMessage } from '@sa-ecommerce/ui/api.js';
	import { formatRupiah } from '@sa-ecommerce/ui/format.js';
	import { t } from '#lib/i18n/locale.svelte.js';
	import { clientId } from '#lib/purchasing.js';

	let {
		open = $bindable(),
		trip,
		onDone
	}: { open: boolean; trip: Trip; onDone: (t: Trip) => void } = $props();
	const m = $derived(t());
	const md = $derived(m.delivery.deposit);

	let amount = $state('');
	let account = $state('');
	let note = $state('');
	// One id per opening, so a double submit books one deposit.
	let requestId = '';
	$effect(() => {
		if (!open) return;
		amount = note = account = '';
		requestId = clientId();
	});
	const value = $derived(parseRupiahInput(amount) ?? '');
	const diff = $derived(value ? Number(value) - Number(trip.cash_held) : null);

	const save = createMutation(() => ({
		mutationFn: () =>
			api.admin.delivery.deposit(trip.id, {
				client_id: requestId,
				cash_account_id: account,
				amount: value,
				note: note.trim()
			}),
		onSuccess: (x) => {
			toast.success(md.done);
			open = false;
			onDone(x);
		},
		onError: (e) => toast.error(errorMessage(e))
	}));
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="sm:max-w-md">
		<Dialog.Header>
			<Dialog.Title>{md.title}</Dialog.Title>
			<Dialog.Description>{md.text(trip.driver.name)}</Dialog.Description>
		</Dialog.Header>
		<form
			class="space-y-4"
			onsubmit={(e) => {
				e.preventDefault();
				if (value && account) save.mutate();
			}}
		>
			<div class="flex items-baseline justify-between rounded-lg bg-muted/60 px-3 py-2">
				<span class="text-sm text-muted-foreground">{md.expected}</span>
				<span class="text-lg font-semibold tabular-nums">{formatRupiah(trip.cash_held)}</span>
			</div>
			<div class="space-y-1.5">
				<Label for="deposit-amount">{md.amount}</Label>
				<Input
					id="deposit-amount"
					bind:value={amount}
					inputmode="numeric"
					required
					placeholder="0"
					class="text-right tabular-nums"
					aria-describedby="deposit-diff"
				/>
				<p
					id="deposit-diff"
					class="min-h-4 text-xs {diff ? 'text-warning-text' : 'text-muted-foreground'}"
					aria-live="polite"
				>
					{#if diff === 0}{md.exact}
					{:else if diff !== null && diff < 0}{md.short(formatRupiah(String(-diff)))}
					{:else if diff !== null}{md.over(formatRupiah(String(diff)))}{/if}
				</p>
			</div>
			<AccountSelect
				id="deposit-account"
				label={md.account}
				bind:value={account}
				prefer="cash"
				branch={trip.branch_id}
			/>
			<div class="space-y-1.5">
				<Label for="deposit-note">{md.note}</Label>
				<Textarea id="deposit-note" bind:value={note} rows={2} maxlength={300} />
			</div>
			<Dialog.Footer>
				<Button variant="outline" onclick={() => (open = false)}>{m.common.cancel}</Button>
				<Button type="submit" disabled={save.isPending || !value || !account}>
					{save.isPending ? m.common.saving : md.action}
				</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>
