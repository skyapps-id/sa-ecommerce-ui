<script lang="ts">
	import { useQueryClient } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import type { StoreBuyer, StoreBuyerInput } from '@sa-ecommerce/api';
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
		/** Null adds a new buyer. */
		editing?: StoreBuyer | null;
		/** What a new buyer starts with. */
		name?: string;
		phone?: string;
		onsaved?: (b: StoreBuyer) => void;
	}
	let { open = $bindable(), editing = null, name = '', phone = '', onsaved }: Props = $props();

	const queryClient = useQueryClient();
	const m = $derived(t());
	const mb = $derived(m.receivables.buyers);
	const manage = $derived(may('receivable.manage'));

	let form = $state({ name: '', phone: '', address: '', notes: '', limit: '', active: true });
	let errors = $state<Record<string, string>>({});
	let busy = $state(false);
	$effect(() => {
		if (!open) return;
		form = {
			name: editing?.name ?? name.trim(),
			phone: editing?.phone ?? phone.trim(),
			address: editing?.address ?? '',
			notes: editing?.notes ?? '',
			limit: editing?.credit_limit ? String(Number(editing.credit_limit)) : '',
			active: editing?.is_active ?? true
		};
		errors = {};
	});

	async function save(e: SubmitEvent) {
		e.preventDefault();
		// The dialog may stand inside the form of a sale.
		e.stopPropagation();
		busy = true;
		errors = {};
		try {
			const input: StoreBuyerInput = {
				name: form.name.trim(),
				phone: form.phone.trim(),
				address: form.address.trim(),
				notes: form.notes.trim(),
				is_active: form.active
			};
			if (manage && form.limit.trim()) {
				input.credit_limit = moneyInput(form.limit) || form.limit.trim();
			}
			const saved = editing
				? await api.admin.receivables.buyers.update(editing.id, input)
				: await api.admin.receivables.buyers.create(input);
			toast.success(mb.saved);
			void queryClient.invalidateQueries({ queryKey: ['receivables'] });
			open = false;
			onsaved?.(saved);
		} catch (err) {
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
			<Dialog.Title>{editing ? mb.editTitle : mb.newTitle}</Dialog.Title>
		</Dialog.Header>
		<form class="space-y-4" onsubmit={save}>
			<div class="space-y-1.5">
				<Label for="buyer-name">{mb.name}</Label>
				<Input
					id="buyer-name"
					bind:value={form.name}
					maxlength={100}
					required
					autocomplete="off"
					aria-invalid={!!errors.name}
				/>
				{@render wrong('name')}
			</div>
			<div class="space-y-1.5">
				<Label for="buyer-phone">{mb.phone}</Label>
				<Input
					id="buyer-phone"
					type="tel"
					bind:value={form.phone}
					maxlength={30}
					autocomplete="off"
					aria-invalid={!!errors.phone}
				/>
				{@render wrong('phone')}
			</div>
			<div class="space-y-1.5">
				<Label for="buyer-address">{mb.address}</Label>
				<Textarea id="buyer-address" bind:value={form.address} rows={2} maxlength={300} />
			</div>
			{#if manage}
				<div class="space-y-1.5">
					<Label for="buyer-limit">{mb.limit}</Label>
					<Input
						id="buyer-limit"
						inputmode="numeric"
						bind:value={form.limit}
						placeholder={mb.noLimit}
						class="font-mono"
						autocomplete="off"
						aria-invalid={!!errors.credit_limit}
						aria-describedby="buyer-limit-hint"
					/>
					<p
						id="buyer-limit-hint"
						class={cn(
							'text-xs',
							errors.credit_limit ? 'text-destructive' : 'text-muted-foreground'
						)}
					>
						{errors.credit_limit ? mb.fieldErrors.credit_limit : mb.limitHint}
					</p>
				</div>
			{/if}
			<div class="space-y-1.5">
				<Label for="buyer-notes">{mb.notes}</Label>
				<Input id="buyer-notes" bind:value={form.notes} maxlength={500} />
			</div>
			{#if editing}
				<div>
					<div class="flex items-center gap-2">
						<input
							type="checkbox"
							id="buyer-active"
							bind:checked={form.active}
							class="size-4 accent-primary"
							aria-describedby="buyer-active-hint"
						/>
						<Label for="buyer-active" class="font-normal">{mb.active}</Label>
					</div>
					<p id="buyer-active-hint" class="mt-1 text-xs text-muted-foreground">{mb.activeHint}</p>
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
	{#if errors[field]}<p class="text-xs text-destructive">{mb.fieldErrors[field]}</p>{/if}
{/snippet}
