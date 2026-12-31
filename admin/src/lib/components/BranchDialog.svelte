<script lang="ts">
	import { useQueryClient } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import type { Branch } from '@sa-ecommerce/api';
	import * as Dialog from '@sa-ecommerce/ui/components/ui/dialog/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { Label } from '@sa-ecommerce/ui/components/ui/label/index.js';
	import { api, errorMessage, fieldErrors } from '@sa-ecommerce/ui/api.js';
	import { t } from '#lib/i18n/locale.svelte.js';

	/** editing null adds a branch. */
	let { open = $bindable(), editing }: { open: boolean; editing: Branch | null } = $props();
	const m = $derived(t());
	const mb = $derived(m.branches);
	const queryClient = useQueryClient();

	let name = $state('');
	let code = $state('');
	let city = $state('');
	let phone = $state('');
	let errors = $state<Record<string, string>>({});
	let busy = $state(false);

	$effect(() => {
		if (!open) return;
		name = editing?.name ?? '';
		code = editing?.code ?? '';
		city = editing?.city ?? '';
		phone = editing?.phone ?? '';
		errors = {};
	});

	async function save(e: SubmitEvent) {
		e.preventDefault();
		busy = true;
		errors = {};
		const input = {
			name: name.trim(),
			code: code.trim().toUpperCase(),
			city: city.trim(),
			phone: phone.trim()
		};
		try {
			if (editing) await api.admin.branches.update(editing.id, input);
			else await api.admin.branches.create(input);
			toast.success(editing ? mb.saved : mb.created);
			void queryClient.invalidateQueries({ queryKey: ['branches'] });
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
	<Dialog.Content class="sm:max-w-lg">
		<Dialog.Header>
			<Dialog.Title>{editing ? mb.editTitle : mb.newTitle}</Dialog.Title>
		</Dialog.Header>
		<form class="min-w-0 space-y-4" onsubmit={save}>
			<div class="grid gap-4 sm:grid-cols-[minmax(0,1fr)_9rem]">
				<div class="space-y-1.5">
					<Label for="branch-name">{mb.name}</Label>
					<Input
						id="branch-name"
						bind:value={name}
						maxlength={100}
						required
						placeholder={mb.namePlaceholder}
						aria-invalid={!!errors.name}
					/>
				</div>
				<div class="space-y-1.5">
					<Label for="branch-code">{mb.code}</Label>
					<Input
						id="branch-code"
						bind:value={code}
						maxlength={16}
						required
						class="font-mono uppercase"
						aria-invalid={!!errors.code}
					/>
				</div>
			</div>
			<div class="grid gap-4 sm:grid-cols-2">
				<div class="space-y-1.5">
					<Label for="branch-city">{mb.city}</Label>
					<Input
						id="branch-city"
						bind:value={city}
						maxlength={60}
						aria-invalid={!!errors.city}
						aria-describedby="branch-city-help"
					/>
				</div>
				<div class="space-y-1.5">
					<Label for="branch-phone">{mb.phone}</Label>
					<Input
						id="branch-phone"
						type="tel"
						bind:value={phone}
						maxlength={20}
						aria-invalid={!!errors.phone}
					/>
				</div>
				<p id="branch-city-help" class="-mt-2 text-xs text-muted-foreground sm:col-span-2">
					{mb.cityHelp}
				</p>
			</div>
			<Dialog.Footer>
				<Button type="button" variant="outline" onclick={() => (open = false)}>
					{m.common.cancel}
				</Button>
				<Button type="submit" disabled={busy}>{busy ? m.common.saving : m.common.save}</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>
