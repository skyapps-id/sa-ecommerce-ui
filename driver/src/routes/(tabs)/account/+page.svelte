<script lang="ts">
	import { createQuery, useQueryClient } from '@tanstack/svelte-query';
	import { mode, setMode } from 'mode-watcher';
	import ChevronDownIcon from '@lucide/svelte/icons/chevron-down';
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import KeyRoundIcon from '@lucide/svelte/icons/key-round';
	import LanguagesIcon from '@lucide/svelte/icons/languages';
	import LogOutIcon from '@lucide/svelte/icons/log-out';
	import MoonIcon from '@lucide/svelte/icons/moon';
	import { LOCALES, type Locale } from '@sa-ecommerce/api';
	import { api } from '@sa-ecommerce/ui/api.js';
	import { brand } from '@sa-ecommerce/ui/brand.svelte.js';
	import ChangePasswordDialog from '@sa-ecommerce/ui/components/account/ChangePasswordDialog.svelte';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import * as DropdownMenu from '@sa-ecommerce/ui/components/ui/dropdown-menu/index.js';
	import { Switch } from '@sa-ecommerce/ui/components/ui/switch/index.js';
	import { LANGUAGE_NAME } from '@sa-ecommerce/ui/i18n/index.js';
	import { locale, t } from '@sa-ecommerce/ui/i18n/locale.svelte.js';
	import { session } from '@sa-ecommerce/ui/session.svelte.js';
	import Vehicle from '#lib/components/Vehicle.svelte';
	import { own } from '#lib/i18n/locale.svelte.js';
	import { signOut } from '#lib/sign-out.js';

	const m = $derived(own());
	const mu = $derived(t());
	const queryClient = useQueryClient();
	let changing = $state(false);

	// Their vehicle comes with their trips.
	const lastQ = createQuery(() => ({
		queryKey: ['trips', 'mine', 'last'],
		queryFn: () => api.admin.delivery.mine({ limit: 1 })
	}));
	const driver = $derived(lastQ.data?.list[0]?.driver);
	const row =
		'flex min-h-14 w-full cursor-pointer items-center gap-3 px-4 text-left text-base outline-none hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset active:bg-muted';
</script>

<svelte:head><title>{m.account.title}{brand.name ? ` | ${brand.name}` : ''}</title></svelte:head>

<h1 class="text-title font-bold tracking-tight">{m.account.title}</h1>

{#if session.admin}
	<div class="space-y-4 lg:grid lg:grid-cols-2 lg:items-start lg:gap-6 lg:space-y-0">
		<section class="rounded-2xl border bg-card p-4 shadow-sm">
			<div class="flex items-center gap-4">
				<span
					class="grid size-14 shrink-0 place-items-center rounded-full bg-primary text-base font-bold text-primary-foreground uppercase"
					aria-hidden="true"
				>
					{session.admin.name.trim().charAt(0)}
				</span>
				<div class="min-w-0">
					<h2 class="truncate text-base font-bold">{session.admin.name}</h2>
					<p class="truncate text-note text-muted-foreground">{session.admin.email}</p>
					{#if driver?.phone}
						<p class="text-note text-muted-foreground tabular-nums">{driver.phone}</p>
					{/if}
				</div>
			</div>
			{#if driver}
				<div class="mt-4 flex items-center justify-between gap-4 border-t pt-2">
					<div>
						<p class="text-note text-muted-foreground">{mu.delivery.detail.vehicle}</p>
						<p class="text-base font-semibold">{m.account.vehicle[driver.vehicle]}</p>
						{#if driver.plate_no}
							<p class="text-base font-semibold tabular-nums">{driver.plate_no}</p>
						{/if}
					</div>
					<Vehicle vehicle={driver.vehicle} />
				</div>
			{/if}
		</section>

		<div class="space-y-4">
			<section
				class="divide-y overflow-hidden rounded-2xl border bg-card shadow-sm"
				aria-label={m.account.settings}
			>
				<DropdownMenu.Root>
					<DropdownMenu.Trigger class={row}>
						<LanguagesIcon class="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
						<span class="flex-1">{mu.layout.language}</span>
						<span class="text-note text-muted-foreground">{LANGUAGE_NAME[locale.current]}</span>
						<ChevronDownIcon class="size-5 text-muted-foreground" aria-hidden="true" />
					</DropdownMenu.Trigger>
					<DropdownMenu.Content align="end" class="w-56">
						<DropdownMenu.RadioGroup
							bind:value={() => locale.current, (l) => locale.set(l as Locale)}
							aria-label={mu.layout.language}
						>
							{#each LOCALES as l (l)}
								<DropdownMenu.RadioItem value={l} lang={l} closeOnSelect class="min-h-12 text-base">
									{LANGUAGE_NAME[l]}
								</DropdownMenu.RadioItem>
							{/each}
						</DropdownMenu.RadioGroup>
					</DropdownMenu.Content>
				</DropdownMenu.Root>
				<label class={row}>
					<MoonIcon class="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
					<span class="flex-1">{m.account.dark}</span>
					<Switch
						bind:checked={() => mode.current === 'dark', (on) => setMode(on ? 'dark' : 'light')}
					/>
				</label>
				<button type="button" class={row} onclick={() => (changing = true)}>
					<KeyRoundIcon class="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
					<span class="flex-1">{mu.access.changePassword}</span>
					<ChevronRightIcon class="size-5 text-muted-foreground" aria-hidden="true" />
				</button>
			</section>
			<Button variant="destructive" class="h-12 w-full" onclick={() => signOut(queryClient)}>
				<LogOutIcon aria-hidden="true" />{mu.auth.signOut}
			</Button>
		</div>
	</div>
	<ChangePasswordDialog bind:open={changing} />
{/if}
