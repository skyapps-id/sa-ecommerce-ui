<script lang="ts">
	import { useQueryClient } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import type { Supplier, SupplierInput } from '@sa-ecommerce/api';
	import * as Dialog from '@sa-ecommerce/ui/components/ui/dialog/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { Label } from '@sa-ecommerce/ui/components/ui/label/index.js';
	import { Textarea } from '@sa-ecommerce/ui/components/ui/textarea/index.js';
	import { api, errorMessage, fieldErrors } from '@sa-ecommerce/ui/api.js';
	import { t } from '#lib/i18n/locale.svelte.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';

	interface Props {
		open: boolean;
		/** Null adds a new supplier. */
		editing?: Supplier | null;
		onsaved?: (s: Supplier) => void;
	}

	let { open = $bindable(), editing = null, onsaved }: Props = $props();

	const queryClient = useQueryClient();
	const m = $derived(t());
	const ms = $derived(m.suppliers);

	const blank = (): Required<SupplierInput> => ({
		code: '',
		name: '',
		contact_name: '',
		phone: '',
		email: '',
		address: '',
		tax_id: '',
		payment_term_days: 0,
		bank_name: '',
		bank_account_no: '',
		bank_account_name: '',
		notes: ''
	});

	let form = $state(blank());
	let errors = $state<Record<string, string>>({});
	let busy = $state(false);

	$effect(() => {
		if (!open) return;
		form = editing
			? {
					code: editing.code,
					name: editing.name,
					contact_name: editing.contact_name,
					phone: editing.phone,
					email: editing.email,
					address: editing.address,
					tax_id: editing.tax_id,
					payment_term_days: editing.payment_term_days,
					bank_name: editing.bank_name,
					bank_account_no: editing.bank_account_no,
					bank_account_name: editing.bank_account_name,
					notes: editing.notes
				}
			: blank();
		errors = {};
	});

	async function save(e: SubmitEvent) {
		e.preventDefault();
		busy = true;
		errors = {};
		try {
			const input: SupplierInput = {
				...Object.fromEntries(
					Object.entries(form).map(([k, v]) => [k, typeof v === 'string' ? v.trim() : v])
				),
				name: form.name.trim(),
				code: form.code.trim().toUpperCase(),
				payment_term_days: Number(form.payment_term_days) || 0
			};
			const saved = editing
				? await api.admin.purchasing.suppliers.update(editing.id, input)
				: await api.admin.purchasing.suppliers.create(input);
			toast.success(ms.saved);
			await queryClient.invalidateQueries({ queryKey: ['purchasing'] });
			onsaved?.(saved);
			open = false;
		} catch (err) {
			errors = fieldErrors(err);
			toast.error(errorMessage(err));
		} finally {
			busy = false;
		}
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
		<Dialog.Header>
			<Dialog.Title>{editing ? ms.editTitle : ms.newTitle}</Dialog.Title>
		</Dialog.Header>
		<form class="space-y-4" onsubmit={save}>
			<div class="grid gap-4 sm:grid-cols-[10rem_1fr]">
				<div class="space-y-1.5">
					<Label for="sup-code">{ms.code}</Label>
					<Input
						id="sup-code"
						bind:value={form.code}
						maxlength={32}
						class="font-mono uppercase"
						placeholder="SUP-0001"
						aria-invalid={!!errors.code}
						aria-describedby="sup-code-hint"
					/>
					<p
						id="sup-code-hint"
						class={cn('text-xs', errors.code ? 'text-destructive' : 'text-muted-foreground')}
					>
						{errors.code ? m.fields.fallback : ms.codeHint}
					</p>
				</div>
				<div class="space-y-1.5">
					<Label for="sup-name">{ms.name}</Label>
					<Input
						id="sup-name"
						bind:value={form.name}
						maxlength={150}
						required
						aria-invalid={!!errors.name}
					/>
				</div>
			</div>
			<div class="grid gap-4 sm:grid-cols-2">
				<div class="space-y-1.5">
					<Label for="sup-contact">{ms.contactName}</Label>
					<Input id="sup-contact" bind:value={form.contact_name} maxlength={100} />
				</div>
				<div class="space-y-1.5">
					<Label for="sup-phone">{ms.phone}</Label>
					<Input id="sup-phone" type="tel" bind:value={form.phone} maxlength={32} />
				</div>
				<div class="space-y-1.5">
					<Label for="sup-email">{ms.email}</Label>
					<Input
						id="sup-email"
						type="email"
						bind:value={form.email}
						maxlength={150}
						aria-invalid={!!errors.email}
					/>
				</div>
				<div class="space-y-1.5">
					<Label for="sup-term">{ms.termDays}</Label>
					<Input
						id="sup-term"
						type="number"
						min={0}
						max={365}
						bind:value={form.payment_term_days}
						aria-invalid={!!errors.payment_term_days}
					/>
				</div>
			</div>
			<div class="space-y-1.5">
				<Label for="sup-address">{ms.address}</Label>
				<Textarea id="sup-address" bind:value={form.address} rows={2} maxlength={500} />
			</div>
			<div class="space-y-1.5">
				<Label for="sup-tax">{ms.taxId}</Label>
				<Input id="sup-tax" bind:value={form.tax_id} maxlength={32} />
			</div>
			<fieldset class="grid gap-4 rounded-lg border p-3 sm:grid-cols-3">
				<legend class="px-1 text-sm font-medium">{ms.bank}</legend>
				<div class="space-y-1.5">
					<Label for="sup-bank">{ms.bankName}</Label>
					<Input id="sup-bank" bind:value={form.bank_name} maxlength={64} />
				</div>
				<div class="space-y-1.5">
					<Label for="sup-bank-no">{ms.bankAccountNo}</Label>
					<Input id="sup-bank-no" bind:value={form.bank_account_no} maxlength={64} />
				</div>
				<div class="space-y-1.5">
					<Label for="sup-bank-name">{ms.bankAccountName}</Label>
					<Input id="sup-bank-name" bind:value={form.bank_account_name} maxlength={100} />
				</div>
			</fieldset>
			<div class="space-y-1.5">
				<Label for="sup-notes">{ms.notes}</Label>
				<Textarea id="sup-notes" bind:value={form.notes} rows={2} maxlength={500} />
			</div>
			<Dialog.Footer>
				<Button type="button" variant="outline" onclick={() => (open = false)}>
					{m.common.cancel}
				</Button>
				<Button type="submit" disabled={busy}>{m.common.save}</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>
