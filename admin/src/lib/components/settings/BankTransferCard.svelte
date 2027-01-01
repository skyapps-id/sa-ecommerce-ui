<script lang="ts">
	import { createMutation, createQuery, useQueryClient } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import { beforeNavigate } from '$app/navigation';
	import LandmarkIcon from '@lucide/svelte/icons/landmark';
	import type { TransferSettings } from '@sa-ecommerce/api';
	import RoutesFooter from './RoutesFooter.svelte';
	import SettingsCard from './SettingsCard.svelte';
	import { Skeleton } from '@sa-ecommerce/ui/components/ui/skeleton/index.js';
	import { api, errorMessage } from '@sa-ecommerce/ui/api.js';
	import { t } from '#lib/i18n/locale.svelte.js';
	import { may } from '#lib/session.svelte.js';

	const m = $derived(t());
	const mt = $derived(m.integrations.transfer);
	const queryClient = useQueryClient();
	const key = ['settings', 'bank-transfer'];

	const settingsQ = createQuery(() => ({
		queryKey: key,
		queryFn: () => api.admin.settings.bankTransfer()
	}));
	const saved = $derived(settingsQ.data);

	let enabled = $state(false);
	let chosen = $state<string[]>([]);
	let loadedFrom = $state.raw<TransferSettings>();
	function load(s: TransferSettings) {
		loadedFrom = s;
		enabled = s.enabled;
		chosen = [...s.account_ids];
	}
	$effect(() => {
		if (saved && saved !== loadedFrom) load(saved);
	});

	const dirty = $derived(
		!!saved &&
			(enabled !== saved.enabled ||
				[...chosen].sort().join() !== [...saved.account_ids].sort().join())
	);
	const lacking = $derived(enabled && chosen.length === 0);

	const save = createMutation(() => ({
		mutationFn: () => api.admin.settings.saveBankTransfer({ enabled, account_ids: chosen }),
		onSuccess: (data) => {
			queryClient.setQueryData(key, data);
			toast.success(mt.saved);
		},
		onError: (e) => toast.error(errorMessage(e))
	}));

	beforeNavigate(({ cancel, type }) => {
		if (dirty && !save.isPending && (type === 'leave' || !confirm(m.settings.leave))) cancel();
	});

	const toggle = (id: string, on: boolean) =>
		(chosen = on ? [...chosen, id] : chosen.filter((x) => x !== id));
</script>

<SettingsCard id="sec-bank-transfer" icon={LandmarkIcon} title={mt.title} help={mt.help}>
	{#if settingsQ.error}
		<p class="text-sm text-destructive">{errorMessage(settingsQ.error)}</p>
	{:else if !saved}
		<Skeleton class="h-40 w-full" />
	{:else}
		<form
			onsubmit={(e) => {
				e.preventDefault();
				save.mutate();
			}}
		>
			<label class="flex cursor-pointer items-start gap-3 text-sm">
				<input
					type="checkbox"
					class="mt-0.5 size-4 shrink-0 accent-primary"
					bind:checked={enabled}
				/>
				<span>
					<span class="block font-medium">{mt.on}</span>
					<span class="text-muted-foreground">{mt.onHelp}</span>
				</span>
			</label>

			<fieldset class="mt-5">
				<legend class="text-sm font-medium">{mt.accounts}</legend>
				<p class="mb-2 text-sm text-muted-foreground">{mt.accountsHelp}</p>
				{#if saved.accounts.length === 0}
					<p class="rounded-lg border border-dashed p-5 text-center text-sm text-muted-foreground">
						{mt.none}
					</p>
				{:else}
					<ul class="grid gap-2 sm:grid-cols-2">
						{#each saved.accounts as a (a.id)}
							<li>
								<label
									class="flex h-full min-h-11 cursor-pointer items-start gap-3 rounded-md border px-3 py-2.5 text-sm transition-colors hover:bg-muted/50 has-checked:border-primary has-checked:bg-primary/5 has-disabled:cursor-not-allowed has-disabled:bg-muted/40"
								>
									<!-- One that can no longer be used may still be taken off. -->
									<input
										type="checkbox"
										class="mt-0.5 size-4 shrink-0 accent-primary"
										checked={chosen.includes(a.id)}
										disabled={!a.usable && !chosen.includes(a.id)}
										onchange={(e) => toggle(a.id, e.currentTarget.checked)}
									/>
									<span class="min-w-0">
										<span class="block font-medium wrap-break-word">{a.name}</span>
										{#if a.usable}
											<span class="block text-muted-foreground">
												{a.bank_name} <span class="font-mono">{a.account_number}</span>
											</span>
											<span class="block wrap-break-word text-muted-foreground">
												{a.account_holder}
											</span>
										{:else}
											<span class="block text-warning-text">
												{a.is_active ? mt.incomplete : mt.inactive}
											</span>
										{/if}
									</span>
								</label>
							</li>
						{/each}
					</ul>
				{/if}
				{#if may('cash.view') && (saved.accounts.some((a) => !a.usable) || !saved.accounts.length)}
					<a href="/cash-accounts" class="mt-2 inline-block text-sm text-primary hover:underline">
						{mt.manage}
					</a>
				{/if}
				{#if lacking}
					<p class="mt-2 text-sm text-destructive" role="alert">{mt.pick}</p>
				{/if}
			</fieldset>
			<RoutesFooter
				{dirty}
				saving={save.isPending}
				blocked={lacking}
				ondiscard={() => load(saved)}
			/>
		</form>
	{/if}
</SettingsCard>
