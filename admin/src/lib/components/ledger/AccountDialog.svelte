<script lang="ts">
	import { useQueryClient } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import type { LedgerAccount, LedgerAccountType } from '@sa-ecommerce/api';
	import * as AlertDialog from '@sa-ecommerce/ui/components/ui/alert-dialog/index.js';
	import * as Dialog from '@sa-ecommerce/ui/components/ui/dialog/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { Label } from '@sa-ecommerce/ui/components/ui/label/index.js';
	import { Switch } from '@sa-ecommerce/ui/components/ui/switch/index.js';
	import { api, ApiError, errorMessage, fieldErrors } from '@sa-ecommerce/ui/api.js';
	import { ACCOUNT_CLASSES, ACCOUNT_TYPES, accountName, TYPE_CLASS } from '#lib/ledger.js';
	import { nativeSelect } from '#lib/stock.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';

	interface Props {
		open: boolean;
		/** Null adds a new account. */
		editing: LedgerAccount | null;
	}
	let { open = $bindable(), editing }: Props = $props();

	const queryClient = useQueryClient();
	const m = $derived(t());
	const ma = $derived(m.accounting);
	const mc = $derived(ma.chart);

	const blank = {
		code: '',
		name: '',
		name_en: '',
		type: 'expense' as LedgerAccountType,
		is_active: true
	};
	let form = $state({ ...blank });
	let errors = $state<Record<string, string>>({});
	let busy = $state(false);
	let deleting = $state(false);

	$effect(() => {
		if (!open) return;
		const a = editing;
		form = a
			? { code: a.code, name: a.name, name_en: a.name_en, type: a.type, is_active: a.is_active }
			: { ...blank };
		errors = {};
	});

	const typeLocked = $derived(!!editing && (editing.is_system || editing.has_entries));
	const deletable = $derived(!!editing && !editing.is_system && !editing.has_entries);

	async function run(call: () => Promise<unknown>, done: string) {
		busy = true;
		errors = {};
		try {
			await call();
			toast.success(done);
			await queryClient.invalidateQueries({ queryKey: ['ledger'] });
			deleting = false;
			open = false;
		} catch (err) {
			errors = fieldErrors(err);
			if (errors.code) errors.code = mc.codeError;
			if (err instanceof ApiError && err.code === 'LEDGER_CODE_TAKEN')
				errors.code = errorMessage(err);
			toast.error(errorMessage(err));
		} finally {
			busy = false;
		}
	}

	function save(e: SubmitEvent) {
		e.preventDefault();
		const input = {
			...form,
			code: form.code.trim(),
			name: form.name.trim(),
			name_en: form.name_en.trim()
		};
		const accounts = api.admin.ledger.accounts;
		void run(
			() => (editing ? accounts.update(editing.id, input) : accounts.create(input)),
			mc.saved
		);
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="sm:max-w-lg">
		<Dialog.Header>
			<Dialog.Title>{editing ? mc.editTitle : mc.newTitle}</Dialog.Title>
		</Dialog.Header>
		<form class="space-y-4" onsubmit={save}>
			<div class="grid gap-4 sm:grid-cols-[9rem_1fr]">
				<div class="space-y-1.5">
					<Label for="acc-code">{ma.code}</Label>
					<Input
						id="acc-code"
						bind:value={form.code}
						maxlength={20}
						required
						class="font-mono"
						placeholder={mc.codeHint}
						aria-invalid={!!errors.code}
						aria-describedby={errors.code ? 'acc-code-error' : undefined}
					/>
				</div>
				<div class="space-y-1.5">
					<Label for="acc-type">{ma.type}</Label>
					<select
						id="acc-type"
						bind:value={form.type}
						disabled={typeLocked}
						class="{nativeSelect} w-full"
						aria-describedby="acc-type-hint"
					>
						{#if form.type === 'cash_bank'}
							<option value="cash_bank">{ma.types.cash_bank}</option>
						{/if}
						{#each ACCOUNT_CLASSES as c (c)}
							<optgroup label={ma.classes[c]}>
								{#each ACCOUNT_TYPES.filter((k) => TYPE_CLASS[k] === c) as k (k)}
									<option value={k}>{ma.types[k]}</option>
								{/each}
							</optgroup>
						{/each}
					</select>
				</div>
				{#if errors.code}
					<p id="acc-code-error" class="-mt-2 text-xs text-destructive sm:col-span-2">
						{errors.code}
					</p>
				{/if}
				<p id="acc-type-hint" class="-mt-2 text-xs text-muted-foreground sm:col-span-2">
					{typeLocked ? mc.typeLocked : mc.cashHint}
				</p>
			</div>
			<div class="grid gap-4 sm:grid-cols-2">
				<div class="space-y-1.5">
					<Label for="acc-name">{mc.name}</Label>
					<Input
						id="acc-name"
						bind:value={form.name}
						maxlength={100}
						required
						aria-invalid={!!errors.name}
					/>
				</div>
				<div class="space-y-1.5">
					<Label for="acc-name-en">{mc.nameEn}</Label>
					<Input id="acc-name-en" bind:value={form.name_en} maxlength={100} lang="en" />
				</div>
			</div>
			<label class="flex items-center justify-between gap-4">
				<span class="text-sm">
					{mc.active}
					{#if editing?.is_system}
						<span class="block text-xs text-muted-foreground">{mc.systemActive}</span>
					{/if}
				</span>
				<Switch bind:checked={form.is_active} disabled={editing?.is_system} />
			</label>
			<Dialog.Footer>
				{#if deletable}
					<Button
						type="button"
						variant="ghost"
						class="text-destructive hover:text-destructive sm:mr-auto"
						disabled={busy}
						onclick={() => (deleting = true)}
					>
						{m.common.delete}
					</Button>
				{/if}
				<Button type="button" variant="outline" onclick={() => (open = false)}>
					{m.common.cancel}
				</Button>
				<Button type="submit" disabled={busy || !form.code.trim() || !form.name.trim()}>
					{busy ? m.common.saving : m.common.save}
				</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>

<AlertDialog.Root bind:open={deleting}>
	<AlertDialog.Content>
		<AlertDialog.Header>
			<AlertDialog.Title>
				{mc.deleteTitle(editing ? accountName(editing, locale.current) : '')}
			</AlertDialog.Title>
			<AlertDialog.Description>{mc.deleteBody}</AlertDialog.Description>
		</AlertDialog.Header>
		<AlertDialog.Footer>
			<AlertDialog.Cancel>{m.common.cancel}</AlertDialog.Cancel>
			<AlertDialog.Action
				variant="destructive"
				disabled={busy}
				onclick={() =>
					editing && run(() => api.admin.ledger.accounts.remove(editing.id), mc.deleted)}
			>
				{m.common.delete}
			</AlertDialog.Action>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>
