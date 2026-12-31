<script lang="ts">
	import KeyRoundIcon from '@lucide/svelte/icons/key-round';
	import LogOutIcon from '@lucide/svelte/icons/log-out';
	import MoonIcon from '@lucide/svelte/icons/moon';
	import SunIcon from '@lucide/svelte/icons/sun';
	import { LOCALES, type Locale } from '@sa-ecommerce/api';
	import { mode, toggleMode } from 'mode-watcher';
	import { useQueryClient } from '@tanstack/svelte-query';
	import * as DropdownMenu from '@sa-ecommerce/ui/components/ui/dropdown-menu/index.js';
	import { signOut } from '#lib/sign-out.js';
	import { LANGUAGE_NAME } from '@sa-ecommerce/ui/i18n/index.js';
	import { locale, t } from '@sa-ecommerce/ui/i18n/locale.svelte.js';
	import { session } from '@sa-ecommerce/ui/session.svelte.js';
	import ChangePasswordDialog from '@sa-ecommerce/ui/components/account/ChangePasswordDialog.svelte';

	const m = $derived(t());
	const queryClient = useQueryClient();
	let changing = $state(false);
</script>

{#if session.admin}
	<DropdownMenu.Root>
		<DropdownMenu.Trigger
			class="grid size-11 shrink-0 place-items-center rounded-full bg-primary/10 text-base font-semibold text-primary uppercase outline-none focus-visible:ring-2 focus-visible:ring-ring active:bg-primary/20"
			aria-label={m.auth.account}
		>
			<span aria-hidden="true">{session.admin.name.trim().charAt(0)}</span>
		</DropdownMenu.Trigger>
		<DropdownMenu.Content align="end" class="w-56">
			<DropdownMenu.Label class="font-normal">
				<span class="block truncate font-medium">{session.admin.name}</span>
				<span class="block truncate text-xs text-muted-foreground">{session.admin.email}</span>
			</DropdownMenu.Label>
			<DropdownMenu.Separator />
			<DropdownMenu.RadioGroup
				bind:value={() => locale.current, (l) => locale.set(l as Locale)}
				aria-label={m.layout.language}
			>
				{#each LOCALES as l (l)}
					<DropdownMenu.RadioItem value={l} lang={l} closeOnSelect class="min-h-11">
						{LANGUAGE_NAME[l]}
					</DropdownMenu.RadioItem>
				{/each}
			</DropdownMenu.RadioGroup>
			<DropdownMenu.Separator />
			<DropdownMenu.Item class="min-h-11" onSelect={toggleMode}>
				{#if mode.current === 'dark'}
					<SunIcon aria-hidden="true" />{m.layout.toLight}
				{:else}
					<MoonIcon aria-hidden="true" />{m.layout.toDark}
				{/if}
			</DropdownMenu.Item>
			<DropdownMenu.Item class="min-h-11" onSelect={() => (changing = true)}>
				<KeyRoundIcon aria-hidden="true" />
				{m.access.changePassword}
			</DropdownMenu.Item>
			<DropdownMenu.Item class="min-h-11" onSelect={() => signOut(queryClient)}>
				<LogOutIcon aria-hidden="true" />
				{m.auth.signOut}
			</DropdownMenu.Item>
		</DropdownMenu.Content>
	</DropdownMenu.Root>
	<ChangePasswordDialog bind:open={changing} />
{/if}
