<script lang="ts">
	import { createMutation, createQuery, useQueryClient } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import { beforeNavigate } from '$app/navigation';
	import RouteIcon from '@lucide/svelte/icons/route';
	import type { ShippingRoutes } from '@sa-ecommerce/api';
	import RoutesFooter from './RoutesFooter.svelte';
	import SettingsCard from './SettingsCard.svelte';
	import { Label } from '@sa-ecommerce/ui/components/ui/label/index.js';
	import { Skeleton } from '@sa-ecommerce/ui/components/ui/skeleton/index.js';
	import { api, errorMessage } from '@sa-ecommerce/ui/api.js';
	import { t } from '#lib/i18n/locale.svelte.js';
	import { choices, SERVICE_GROUPS } from '#lib/integrations.js';
	import { nativeSelect } from '#lib/stock.js';

	const m = $derived(t());
	const mi = $derived(m.integrations);
	const queryClient = useQueryClient();
	const key = ['settings', 'shipping-routes'];

	const providersQ = createQuery(() => ({
		queryKey: ['settings', 'providers'],
		queryFn: () => api.admin.integrations.providers()
	}));
	const routesQ = createQuery(() => ({
		queryKey: key,
		queryFn: () => api.admin.integrations.shippingRoutes()
	}));
	// Read together: a query only tells about the fields something has read.
	const loaded = $derived.by(() => {
		const [routes, routesError] = [routesQ.data, routesQ.error];
		const [list, listError] = [providersQ.data?.list, providersQ.error];
		return { routes, list, error: routesError ?? listError };
	});
	const providers = $derived(loaded.list ?? []);

	const formOf = (r: ShippingRoutes) =>
		Object.fromEntries(SERVICE_GROUPS.map((g) => [g, r.routes[g] ?? '']));

	let form = $state<Record<string, string> | null>(null);
	let loadedFrom: ShippingRoutes | undefined;
	$effect(() => {
		const r = loaded.routes;
		if (r && r !== loadedFrom) {
			loadedFrom = r;
			form = formOf(r);
		}
	});
	const dirty = $derived(
		!!form && !!loaded.routes && JSON.stringify(form) !== JSON.stringify(formOf(loaded.routes))
	);

	const save = createMutation(() => ({
		mutationFn: (f: Record<string, string>) =>
			api.admin.integrations.saveShippingRoutes({
				routes: Object.fromEntries(Object.entries(f).filter(([, id]) => id))
			}),
		onSuccess: (data) => {
			queryClient.setQueryData(key, data);
			void queryClient.invalidateQueries({ queryKey: ['settings', 'providers'] });
			void queryClient.invalidateQueries({ queryKey: ['settings', 'couriers'] });
			toast.success(mi.routesSaved);
		},
		onError: (e) => toast.error(errorMessage(e))
	}));

	beforeNavigate(({ cancel, type }) => {
		if (dirty && !save.isPending && (type === 'leave' || !confirm(m.settings.leave))) cancel();
	});
</script>

<SettingsCard
	id="sec-shipping-routes"
	icon={RouteIcon}
	title={mi.shippingRoutesTitle}
	help={mi.shippingRoutesHelp}
>
	{#if loaded.error}
		<p class="text-sm text-destructive">{errorMessage(loaded.error)}</p>
	{:else if !form || !loaded.list}
		<Skeleton class="h-24 w-full" />
	{:else}
		<form
			onsubmit={(e) => {
				e.preventDefault();
				if (form) save.mutate(form);
			}}
		>
			<div class="grid gap-x-4 gap-y-5 sm:grid-cols-6 xl:grid-cols-5">
				{#each SERVICE_GROUPS as g, i (g)}
					<!-- Five in a row, or three over two. -->
					<div class="space-y-1.5 {i < 3 ? 'sm:col-span-2' : 'sm:col-span-3'} xl:col-span-1">
						<Label for="group-{g}">{mi.groups[g]}</Label>
						<select
							id="group-{g}"
							bind:value={form[g]}
							class="{nativeSelect} w-full"
							aria-describedby="group-{g}-help"
						>
							<option value="">{mi.off}</option>
							{#each choices(providers, 'shipping', g) as p (p.id)}
								<option value={p.id}>{p.name}</option>
							{/each}
						</select>
						<p id="group-{g}-help" class="text-xs text-muted-foreground">{mi.groupHelp[g]}</p>
					</div>
				{/each}
			</div>
			<RoutesFooter
				{dirty}
				saving={save.isPending}
				ondiscard={() => (form = loaded.routes ? formOf(loaded.routes) : null)}
			/>
		</form>
	{/if}
</SettingsCard>
