<script lang="ts">
	import KeyRoundIcon from '@lucide/svelte/icons/key-round';
	import LayoutDashboardIcon from '@lucide/svelte/icons/layout-dashboard';
	import LogOutIcon from '@lucide/svelte/icons/log-out';
	import MoonIcon from '@lucide/svelte/icons/moon';
	import SunIcon from '@lucide/svelte/icons/sun';
	import UserIcon from '@lucide/svelte/icons/circle-user';
	import { LOCALES, type Locale } from '@sa-ecommerce/api';
	import { mode, toggleMode } from 'mode-watcher';
	import { goto } from '$app/navigation';
	import { useQueryClient } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import { buttonVariants } from '#lib/components/ui/button/index.js';
	import { api, errorMessage } from '#lib/api.js';
	import { onlyDrives } from '#lib/access.js';
	import { LANGUAGE_NAME } from '#lib/i18n/index.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import { session } from '#lib/session.svelte.js';
	import ChangePasswordDialog from '#lib/components/users/ChangePasswordDialog.svelte';
	import { roleName } from '#lib/users.js';

	/**
	 * `driver`: the only menu on the driver's screens, which have no header. It
	 * also holds the language, the theme and the way back to the dashboard.
	 */
	let { driver = false }: { driver?: boolean } = $props();

	const m = $derived(t());
	const row = $derived(driver ? 'min-h-11' : '');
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
			class={driver
				? 'grid size-11 shrink-0 place-items-center rounded-full bg-primary/10 text-base font-semibold text-primary uppercase outline-none focus-visible:ring-2 focus-visible:ring-ring active:bg-primary/20'
				: buttonVariants({ variant: 'ghost', size: 'icon' })}
			aria-label={m.auth.account}
		>
			{#if driver}
				<span aria-hidden="true">{session.admin.name.trim().charAt(0)}</span>
			{:else}
				<UserIcon aria-hidden="true" />
			{/if}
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
			{#if driver}
				<DropdownMenu.RadioGroup
					bind:value={() => locale.current, (l) => locale.set(l as Locale)}
					aria-label={m.layout.language}
				>
					{#each LOCALES as l (l)}
						<DropdownMenu.RadioItem value={l} lang={l} closeOnSelect class={row}>
							{LANGUAGE_NAME[l]}
						</DropdownMenu.RadioItem>
					{/each}
				</DropdownMenu.RadioGroup>
				<DropdownMenu.Separator />
				<DropdownMenu.Item class={row} onSelect={toggleMode}>
					{#if mode.current === 'dark'}
						<SunIcon aria-hidden="true" />{m.layout.toLight}
					{:else}
						<MoonIcon aria-hidden="true" />{m.layout.toDark}
					{/if}
				</DropdownMenu.Item>
				{#if !onlyDrives(session.admin)}
					<DropdownMenu.Item class={row} onSelect={() => goto('/')}>
						<LayoutDashboardIcon aria-hidden="true" />{m.delivery.drive.dashboard}
					</DropdownMenu.Item>
				{/if}
			{/if}
			<DropdownMenu.Item class={row} onSelect={() => (changing = true)}>
				<KeyRoundIcon aria-hidden="true" />
				{m.access.changePassword}
			</DropdownMenu.Item>
			<DropdownMenu.Item class={row} onSelect={signOut}>
				<LogOutIcon aria-hidden="true" />
				{m.auth.signOut}
			</DropdownMenu.Item>
		</DropdownMenu.Content>
	</DropdownMenu.Root>
	<ChangePasswordDialog bind:open={changing} />
{/if}
