<script lang="ts">
	import { useQueryClient } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import { ApiError, type CustomerInput, type StoreCustomer } from '@sa-ecommerce/api';
	import * as Dialog from '@sa-ecommerce/ui/components/ui/dialog/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { Label } from '@sa-ecommerce/ui/components/ui/label/index.js';
	import { Textarea } from '@sa-ecommerce/ui/components/ui/textarea/index.js';
	import { api, errorMessage, fieldErrors } from '@sa-ecommerce/ui/api.js';
	import { moneyInput } from '#lib/purchasing.js';
	import { may } from '#lib/session.svelte.js';
	import { t } from '#lib/i18n/locale.svelte.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';

	interface Props {
		open: boolean;
		/** Null adds a new customer. */
		editing?: StoreCustomer | null;
		/** What a new customer starts with. */
		name?: string;
		phone?: string;
		email?: string;
		onsaved?: (c: StoreCustomer) => void;
		/** Takes the one who has the phone or email already; without it there is a link. */
		onexisting?: (id: string, name: string) => void;
	}
	let {
		open = $bindable(),
		editing = null,
		name = '',
		phone = '',
		email = '',
		onsaved,
		onexisting
	}: Props = $props();

	const queryClient = useQueryClient();
	const m = $derived(t());
	const mc = $derived(m.customers);
	const manage = $derived(may('receivable.manage'));
	/** Theirs to change, in their own account. */
	const own = $derived(!!editing?.has_account);

	let form = $state({
		name: '',
		phone: '',
		email: '',
		address: '',
		notes: '',
		limit: '',
		credit: true
	});
	let existing = $state<{ id: string; name: string } | null>(null);
	let errors = $state<Record<string, string>>({});
	let busy = $state(false);
	$effect(() => {
		if (!open) return;
		form = {
			name: editing?.name ?? name.trim(),
			phone: editing?.phone ?? phone.trim(),
			email: editing?.email ?? email.trim(),
			address: editing?.address ?? '',
			notes: editing?.notes ?? '',
			limit: editing?.credit_limit ? String(Number(editing.credit_limit)) : '',
			credit: editing?.credit_allowed ?? true
		};
		errors = {};
		existing = null;
	});

	async function save(e: SubmitEvent) {
		e.preventDefault();
		// The dialog may stand inside the form of a sale.
		e.stopPropagation();
		busy = true;
		errors = {};
		existing = null;
		try {
			const input: CustomerInput = {
				name: form.name.trim(),
				phone: form.phone.trim(),
				email: form.email.trim(),
				address: form.address.trim(),
				notes: form.notes.trim()
			};
			if (manage) {
				input.credit_allowed = form.credit;
				if (form.limit.trim()) {
					input.credit_limit = moneyInput(form.limit) || form.limit.trim();
				}
			}
			const saved = editing
				? await api.admin.customers.update(editing.id, input)
				: await api.admin.customers.create(input);
			toast.success(mc.saved);
			for (const key of ['customers', 'receivables']) {
				void queryClient.invalidateQueries({ queryKey: [key] });
			}
			open = false;
			onsaved?.(saved);
		} catch (err) {
			if (err instanceof ApiError && err.code === 'CUSTOMER_EXISTS' && err.details?.id) {
				existing = { id: err.details.id, name: err.details.name };
				return;
			}
			errors = fieldErrors(err);
			toast.error(errorMessage(err));
		} finally {
			busy = false;
		}
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="max-h-[90dvh] overflow-y-auto sm:max-w-md">
		<Dialog.Header>
			<Dialog.Title>{editing ? mc.editTitle : mc.newTitle}</Dialog.Title>
		</Dialog.Header>
		<form class="space-y-4" onsubmit={save}>
			<div class="space-y-1.5">
				<Label for="customer-name">{mc.name}</Label>
				<Input
					id="customer-name"
					bind:value={form.name}
					maxlength={100}
					required
					disabled={own}
					autocomplete="off"
					aria-invalid={!!errors.name}
				/>
				{@render wrong('name')}
			</div>
			<div class="space-y-1.5">
				<Label for="customer-phone">{mc.phone}</Label>
				<Input
					id="customer-phone"
					type="tel"
					bind:value={form.phone}
					maxlength={30}
					disabled={own}
					autocomplete="off"
					aria-invalid={!!errors.phone}
				/>
				{@render wrong('phone')}
			</div>
			<div class="space-y-1.5">
				<Label for="customer-email">{mc.email}</Label>
				<Input
					id="customer-email"
					type="email"
					bind:value={form.email}
					maxlength={254}
					disabled={own}
					autocomplete="off"
					aria-invalid={!!errors.email}
					aria-describedby="customer-contact-hint"
				/>
				{@render wrong('email')}
				<p id="customer-contact-hint" class="text-xs text-muted-foreground">
					{own ? mc.ownHint : mc.contactHint}
				</p>
			</div>
			<div class="space-y-1.5">
				<Label for="customer-address">{mc.address}</Label>
				<Textarea id="customer-address" bind:value={form.address} rows={2} maxlength={300} />
			</div>
			{#if manage}
				<div class="flex items-center gap-2">
					<input
						type="checkbox"
						id="customer-credit"
						bind:checked={form.credit}
						class="size-4 accent-primary"
					/>
					<Label for="customer-credit" class="font-normal">{mc.allowCredit}</Label>
				</div>
				<div class="space-y-1.5" hidden={!form.credit}>
					<Label for="customer-limit">{mc.limit}</Label>
					<Input
						id="customer-limit"
						inputmode="numeric"
						bind:value={form.limit}
						placeholder={mc.noLimit}
						class="font-mono"
						autocomplete="off"
						aria-invalid={!!errors.credit_limit}
						aria-describedby="customer-limit-hint"
					/>
					<p
						id="customer-limit-hint"
						class={cn(
							'text-xs',
							errors.credit_limit ? 'text-destructive' : 'text-muted-foreground'
						)}
					>
						{errors.credit_limit ? mc.fieldErrors.credit_limit : mc.limitHint}
					</p>
				</div>
			{/if}
			<div class="space-y-1.5">
				<Label for="customer-notes">{mc.notes}</Label>
				<Input id="customer-notes" bind:value={form.notes} maxlength={500} />
			</div>
			{#if existing}
				<div
					role="alert"
					class="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-destructive/40 p-3 text-sm"
				>
					<p>{mc.exists(existing.name)}</p>
					{#if onexisting}
						<Button
							type="button"
							size="sm"
							onclick={() => {
								const e = existing;
								open = false;
								if (e) onexisting(e.id, e.name);
							}}
						>
							{mc.useExisting}
						</Button>
					{:else}
						<Button size="sm" variant="outline" href="/customers/{existing.id}">
							{mc.openExisting}
						</Button>
					{/if}
				</div>
			{/if}
			<Dialog.Footer>
				<Button type="button" variant="outline" disabled={busy} onclick={() => (open = false)}>
					{m.common.cancel}
				</Button>
				<Button type="submit" disabled={busy || !form.name.trim()}>{m.common.save}</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>

{#snippet wrong(field: string)}
	{#if errors[field]}<p class="text-xs text-destructive">{mc.fieldErrors[field]}</p>{/if}
{/snippet}
