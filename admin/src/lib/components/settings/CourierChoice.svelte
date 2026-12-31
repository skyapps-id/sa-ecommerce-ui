<script lang="ts">
	import { createMutation, createQuery, useQueryClient } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import { beforeNavigate } from '$app/navigation';
	import FlaskConicalIcon from '@lucide/svelte/icons/flask-conical';
	import TruckIcon from '@lucide/svelte/icons/truck';
	import { Skeleton } from '@sa-ecommerce/ui/components/ui/skeleton/index.js';
	import RoutesFooter from './RoutesFooter.svelte';
	import SettingsCard from './SettingsCard.svelte';
	import { api, errorMessage } from '@sa-ecommerce/ui/api.js';
	import { t } from '#lib/i18n/locale.svelte.js';
	import { qualified } from '#lib/integrations.js';

	const m = $derived(t());
	const ms = $derived(m.shipping);
	const queryClient = useQueryClient();
	const key = ['settings', 'couriers'];

	const couriersQ = createQuery(() => ({
		queryKey: key,
		queryFn: () => api.admin.integrations.couriers()
	}));
	const saved = $derived(couriersQ.data?.enabled_couriers ?? []);

	/** What was ticked since the last save; null: nothing. */
	let edited = $state<string[] | null>(null);
	const chosen = $derived(edited ?? saved);
	const dirty = $derived([...chosen].sort().join() !== [...saved].sort().join());

	function toggle(code: string, on: boolean) {
		edited = on ? [...chosen, code] : chosen.filter((c) => c !== code);
	}

	/** Couriers of each provider in use, in the server's order. */
	const byProvider = $derived(
		Object.entries(Object.groupBy(couriersQ.data?.couriers ?? [], (c) => c.provider))
	);
	const names: Record<string, string> = { biteship: 'Biteship', kiriminaja: 'KiriminAja' };
	const count = (provider: string) => chosen.filter((c) => c.startsWith(`${provider}:`)).length;

	const save = createMutation(() => ({
		mutationFn: (codes: string[]) => api.admin.integrations.saveCouriers(codes),
		onSuccess: (data) => {
			queryClient.setQueryData(key, data);
			edited = null;
			toast.success(ms.saved);
		},
		onError: (e) => toast.error(errorMessage(e))
	}));

	beforeNavigate(({ cancel, type }) => {
		if (dirty && !save.isPending && (type === 'leave' || !confirm(m.settings.leave))) cancel();
	});
</script>

<SettingsCard id="sec-couriers" icon={TruckIcon} title={ms.couriersTitle} help={ms.couriersHelp}>
	{#if couriersQ.isError}
		<p class="text-sm text-destructive">{errorMessage(couriersQ.error)}</p>
	{:else if couriersQ.isPending}
		<Skeleton class="h-24 w-full" />
	{:else if !byProvider.length}
		<p class="text-sm text-muted-foreground">{ms.noCouriers}</p>
	{:else}
		<form
			onsubmit={(e) => {
				e.preventDefault();
				save.mutate([...chosen]);
			}}
		>
			<div class="space-y-4">
				{#each byProvider as [provider, couriers] (provider)}
					<fieldset disabled={save.isPending}>
						<legend class="mb-2 flex w-full flex-wrap items-baseline gap-x-2 text-sm">
							<span class="font-medium">{names[provider] ?? ms.sandbox}</span>
							<span class="text-xs text-muted-foreground">
								{count(provider)
									? m.integrations.someCouriers(count(provider))
									: m.integrations.allCouriers}
							</span>
						</legend>
						{#if provider === 'sandbox'}
							<p
								class="mb-3 flex items-start gap-2 rounded-md bg-warning/10 px-3 py-2 text-sm text-warning-text"
							>
								<FlaskConicalIcon class="mt-0.5 size-4 shrink-0" aria-hidden="true" />
								{ms.sandboxHelp}
							</p>
						{/if}
						<div class="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
							{#each couriers ?? [] as c (c.code)}
								<label
									class="flex min-h-11 cursor-pointer items-center gap-3 rounded-md border px-3 py-2 text-sm transition-colors hover:bg-muted/50 has-checked:border-primary has-checked:bg-primary/5"
								>
									<input
										type="checkbox"
										class="size-4 shrink-0 accent-primary"
										checked={chosen.includes(qualified(provider, c.code))}
										onchange={(e) => toggle(qualified(provider, c.code), e.currentTarget.checked)}
									/>
									<span class="min-w-0 truncate font-medium">{c.name}</span>
									<span class="ml-auto font-mono text-xs text-muted-foreground">{c.code}</span>
								</label>
							{/each}
						</div>
					</fieldset>
				{/each}
			</div>
			<RoutesFooter {dirty} saving={save.isPending} ondiscard={() => (edited = null)} />
		</form>
	{/if}
</SettingsCard>
