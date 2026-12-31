<script lang="ts">
	import { toast } from 'svelte-sonner';
	import type { User } from '@sa-ecommerce/api';
	import * as Dialog from '@sa-ecommerce/ui/components/ui/dialog/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { api, errorMessage } from '@sa-ecommerce/ui/api.js';
	import { t } from '#lib/i18n/locale.svelte.js';
	import { MIN_PASSWORD } from '@sa-ecommerce/ui/password.js';
	import PasswordInput from '@sa-ecommerce/ui/components/account/PasswordInput.svelte';

	let { user = $bindable() }: { user: User | null } = $props();
	const m = $derived(t());
	let value = $state('');
	let error = $state('');
	let busy = $state(false);

	$effect(() => {
		if (!user) return;
		value = '';
		error = '';
	});

	// What was wrong may be right by now.
	$effect(() => {
		void value;
		error = '';
	});

	async function save(e: SubmitEvent) {
		e.preventDefault();
		if (!user) return;
		error = value.length < MIN_PASSWORD ? m.access.passwordShort : '';
		if (error) return;
		busy = true;
		try {
			await api.admin.users.setPassword(user.id, value);
			toast.success(m.users.passwordSaved);
			user = null;
		} catch (err) {
			toast.error(errorMessage(err));
		} finally {
			busy = false;
		}
	}
</script>

<Dialog.Root open={!!user} onOpenChange={(v) => !v && (user = null)}>
	<Dialog.Content class="sm:max-w-md">
		<Dialog.Header>
			<Dialog.Title>{user ? m.users.setPassword(user.name) : ''}</Dialog.Title>
			<Dialog.Description>{m.users.setPasswordHelp}</Dialog.Description>
		</Dialog.Header>
		<form class="space-y-4" onsubmit={save} novalidate>
			<PasswordInput
				id="set-password"
				label={m.access.newPassword}
				bind:value
				hint={m.users.passwordHelp}
				{error}
				generate
			/>
			<Dialog.Footer>
				<Button variant="outline" onclick={() => (user = null)}>{m.common.cancel}</Button>
				<Button type="submit" disabled={busy}>{busy ? m.common.saving : m.common.save}</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>
