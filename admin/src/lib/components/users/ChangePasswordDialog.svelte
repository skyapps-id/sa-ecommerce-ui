<script lang="ts">
	import { toast } from 'svelte-sonner';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { api, errorMessage, fieldErrors } from '#lib/api.js';
	import { t } from '#lib/i18n/locale.svelte.js';
	import { MIN_PASSWORD } from '#lib/users.js';
	import PasswordInput from './PasswordInput.svelte';

	let { open = $bindable() }: { open: boolean } = $props();
	const m = $derived(t());
	const ma = $derived(m.access);

	let current = $state('');
	let next = $state('');
	let repeat = $state('');
	let errors = $state<{ current?: string; next?: string; repeat?: string }>({});
	let busy = $state(false);

	$effect(() => {
		if (!open) return;
		current = next = repeat = '';
		errors = {};
	});

	// What was wrong may be right by now.
	$effect(() => {
		void [current, next, repeat];
		errors = {};
	});

	async function save(e: SubmitEvent) {
		e.preventDefault();
		errors = {
			current: current ? undefined : m.users.required,
			next: next.length < MIN_PASSWORD ? ma.passwordShort : undefined,
			repeat: repeat === next ? undefined : ma.passwordDiffers
		};
		if (Object.values(errors).some(Boolean)) return;
		busy = true;
		try {
			await api.admin.auth.changePassword({ current_password: current, new_password: next });
			toast.success(ma.passwordChanged);
			open = false;
		} catch (err) {
			const f = fieldErrors(err);
			if (f.current_password) errors = { current: ma.passwordWrong };
			else if (f.new_password) errors = { next: ma.passwordShort };
			else toast.error(errorMessage(err));
		} finally {
			busy = false;
		}
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="sm:max-w-md">
		<Dialog.Header>
			<Dialog.Title>{ma.changePassword}</Dialog.Title>
			<Dialog.Description>{ma.changePasswordHelp}</Dialog.Description>
		</Dialog.Header>
		<form class="space-y-4" onsubmit={save} novalidate>
			<PasswordInput
				id="own-current"
				label={ma.currentPassword}
				bind:value={current}
				error={errors.current}
				autocomplete="current-password"
			/>
			<PasswordInput
				id="own-new"
				label={ma.newPassword}
				bind:value={next}
				hint={ma.passwordHint}
				error={errors.next}
			/>
			<PasswordInput
				id="own-repeat"
				label={ma.repeatPassword}
				bind:value={repeat}
				error={errors.repeat}
			/>
			<Dialog.Footer>
				<Button variant="outline" onclick={() => (open = false)}>{m.common.cancel}</Button>
				<Button type="submit" disabled={busy}>{busy ? m.common.saving : m.common.save}</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>
