<script lang="ts">
	import KeyRoundIcon from '@lucide/svelte/icons/key-round';
	import LogOutIcon from '@lucide/svelte/icons/log-out';
	import NavigationIcon from '@lucide/svelte/icons/navigation';
	import UserIcon from '@lucide/svelte/icons/circle-user';
	import { PUBLIC_DRIVER_URL } from '$app/env/public';
	import { goto } from '$app/navigation';
	import { useQueryClient } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import * as DropdownMenu from '@sa-ecommerce/ui/components/ui/dropdown-menu/index.js';
	import { buttonVariants } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { api, errorMessage } from '@sa-ecommerce/ui/api.js';
	import { t } from '#lib/i18n/locale.svelte.js';
	import { may, session } from '#lib/session.svelte.js';
	import ChangePasswordDialog from '@sa-ecommerce/ui/components/account/ChangePasswordDialog.svelte';
	import { roleName } from '#lib/users.js';

	const m = $derived(t());
	const queryClient = useQueryClient();
	let changing = $state(false);

	async function signOut() {
		try {
			await api.admin.auth.logout();
		} catch (e) {
			toast.error(errorMessage(e));
			return;
		}
		session.admin = null;
		queryClient.clear();
		toast.success(m.auth.signedOut);
		await goto('/login', { replaceState: true });
	}
</script>

{#if session.admin}
	<DropdownMenu.Root>
		<DropdownMenu.Trigger
			class={buttonVariants({ variant: 'ghost', size: 'icon' })}
			aria-label={m.auth.account}
		>
			<UserIcon aria-hidden="true" />
		</DropdownMenu.Trigger>
		<DropdownMenu.Content align="end" class="w-56">
			<DropdownMenu.Label class="font-normal">
				<span class="block truncate font-medium">{session.admin.name}</span>
				<span class="block truncate text-xs text-muted-foreground">{session.admin.email}</span>
				<span class="mt-1 block truncate text-xs font-medium text-primary">
					{roleName(session.admin.role, m.roles) || m.users.noRole}
				</span>
			</DropdownMenu.Label>
			<DropdownMenu.Separator />
			{#if may('delivery.drive')}
				<DropdownMenu.Item onSelect={() => window.open(PUBLIC_DRIVER_URL, '_blank', 'noopener')}>
					<NavigationIcon aria-hidden="true" />
					{m.layout.driverApp}
				</DropdownMenu.Item>
			{/if}
			<DropdownMenu.Item onSelect={() => (changing = true)}>
				<KeyRoundIcon aria-hidden="true" />
				{m.access.changePassword}
			</DropdownMenu.Item>
			<DropdownMenu.Item onSelect={signOut}>
				<LogOutIcon aria-hidden="true" />
				{m.auth.signOut}
			</DropdownMenu.Item>
		</DropdownMenu.Content>
	</DropdownMenu.Root>
	<ChangePasswordDialog bind:open={changing} />
{/if}
