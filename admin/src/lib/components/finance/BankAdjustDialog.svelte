<script lang="ts">
	import { toast } from 'svelte-sonner';
	import type { BankReconciliation } from '@sa-ecommerce/api';
	import * as Dialog from '@sa-ecommerce/ui/components/ui/dialog/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { Label } from '@sa-ecommerce/ui/components/ui/label/index.js';
	import { api, errorMessage, fieldErrors } from '@sa-ecommerce/ui/api.js';
	import { clientId, moneyInput } from '#lib/purchasing.js';
	import { nativeSelect } from '#lib/stock.js';
	import { t } from '#lib/i18n/locale.svelte.js';

	interface Props {
		open: boolean;
		doc: BankReconciliation;
		onsaved: (r: BankReconciliation) => void;
	}
	let { open = $bindable(), doc, onsaved }: Props = $props();
	const m = $derived(t());
	const mf = $derived(m.finance);
	const mr = $derived(mf.rec);

	let kind = $state<'charge' | 'income'>('charge');
	let date = $state('');
	let amount = $state('');
	let description = $state('');
	let errors = $state<Record<string, string>>({});
	let busy = $state(false);
	let requestId = '';

	let wasOpen = false;
	$effect(() => {
		if (open && !wasOpen) {
			requestId = clientId();
			kind = 'charge';
			date = doc.statement_date;
			amount = '';
			description = '';
			errors = {};
		}
		wasOpen = open;
	});

	async function submit(e: SubmitEvent) {
		e.preventDefault();
		busy = true;
		errors = {};
		try {
			const saved = await api.admin.finance.reconciliations.adjust(doc.id, {
				client_id: requestId,
				kind,
				date,
				amount: moneyInput(amount),
				description: description.trim()
			});
			open = false;
			onsaved(saved);
		} catch (err) {
			errors = fieldErrors(err);
			toast.error(errorMessage(err));
		} finally {
			busy = false;
		}
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="sm:max-w-md">
		<Dialog.Header>
			<Dialog.Title>{mr.adjustTitle}</Dialog.Title>
		</Dialog.Header>
		<form class="space-y-3" onsubmit={submit}>
			<div class="space-y-1.5">
				<Label for="adj-kind">{mr.kind}</Label>
				<select id="adj-kind" bind:value={kind} class="{nativeSelect} w-full">
					<option value="charge">{mr.charge}</option>
					<option value="income">{mr.income}</option>
				</select>
			</div>
			<div class="grid gap-x-4 gap-y-3 sm:grid-cols-2">
				<div class="space-y-1.5">
					<Label for="adj-date">{mf.date}</Label>
					<Input
						id="adj-date"
						type="date"
						bind:value={date}
						max={doc.statement_date}
						required
						aria-invalid={!!errors.date}
					/>
				</div>
				<div class="space-y-1.5">
					<Label for="adj-amount">{mf.amount}</Label>
					<Input
						id="adj-amount"
						inputmode="numeric"
						bind:value={amount}
						required
						placeholder="0"
						class="text-right tabular-nums"
						aria-invalid={!!errors.amount || (!!amount.trim() && !moneyInput(amount))}
					/>
				</div>
			</div>
			<div class="space-y-1.5">
				<Label for="adj-description">{mf.tx.detail}</Label>
				<Input id="adj-description" bind:value={description} maxlength={500} />
			</div>
			<Dialog.Footer>
				<Button type="button" variant="outline" onclick={() => (open = false)}>
					{m.common.cancel}
				</Button>
				<Button type="submit" disabled={busy || !(Number(moneyInput(amount)) > 0)}>
					{mr.adjustSave}
				</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>
