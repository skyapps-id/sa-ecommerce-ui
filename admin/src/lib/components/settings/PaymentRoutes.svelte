<script lang="ts">
	import { createMutation, createQuery, useQueryClient } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import { beforeNavigate } from '$app/navigation';
	import WalletCardsIcon from '@lucide/svelte/icons/wallet-cards';
	import type { PaymentRoutes } from '@sa-ecommerce/api';
	import RoutesFooter from './RoutesFooter.svelte';
	import SettingsCard from './SettingsCard.svelte';
	import { Label } from '@sa-ecommerce/ui/components/ui/label/index.js';
	import { Skeleton } from '@sa-ecommerce/ui/components/ui/skeleton/index.js';
	import { api, errorMessage } from '@sa-ecommerce/ui/api.js';
	import { t } from '#lib/i18n/locale.svelte.js';
	import {
		choices,
		emptyKinds,
		PAYMENT_KINDS,
		paymentForm,
		paymentInput,
		qualified,
		type PaymentForm
	} from '#lib/integrations.js';
	import { nativeSelect } from '#lib/stock.js';

	const m = $derived(t());
	const mi = $derived(m.integrations);
	const queryClient = useQueryClient();
	const key = ['settings', 'payment-routes'];

	const providersQ = createQuery(() => ({
		queryKey: ['settings', 'providers'],
		queryFn: () => api.admin.integrations.providers()
	}));
	const routesQ = createQuery(() => ({
		queryKey: key,
		queryFn: () => api.admin.integrations.paymentRoutes()
	}));
	// Read together: a query only tells about the fields something has read.
	const loaded = $derived.by(() => {
		const [routes, routesError] = [routesQ.data, routesQ.error];
		const [list, listError] = [providersQ.data?.list, providersQ.error];
		return { routes, list, error: routesError ?? listError };
	});
	const providers = $derived(loaded.list ?? []);
	const available = $derived(loaded.routes?.available ?? []);

	let form = $state<PaymentForm | null>(null);
	let loadedFrom: PaymentRoutes | undefined;
	$effect(() => {
		const r = loaded.routes;
		if (r && r !== loadedFrom) {
			loadedFrom = r;
			form = paymentForm(r);
		}
	});

	const hostedBy = $derived(
		providers.filter((p) => p.kind === 'payment' && p.hosted && p.configured)
	);
	// Shown as saved even if its keys are gone, so it can be switched off.
	const kinds = $derived(
		PAYMENT_KINDS.filter((k) => choices(providers, 'payment', k).length > 0 || form?.routes[k])
	);
	const providerOf = (id: string) => providers.find((p) => p.id === id && p.kind === 'payment');
	const methodsOf = (kind: string, provider: string) =>
		available.filter((a) => a.kind === kind && a.provider === provider);

	const text = (f: PaymentForm) => JSON.stringify(paymentInput(f));
	const dirty = $derived(
		!!form && !!loaded.routes && text(form) !== text(paymentForm(loaded.routes))
	);
	const lacking = $derived(form && !form.hosted ? emptyKinds(form, available) : []);
	const nothingOn = $derived(!!form && !form.hosted && !Object.values(form.routes).some(Boolean));

	const save = createMutation(() => ({
		mutationFn: (f: PaymentForm) => api.admin.integrations.savePaymentRoutes(paymentInput(f)),
		onSuccess: (data) => {
			queryClient.setQueryData(key, data);
			void queryClient.invalidateQueries({ queryKey: ['settings', 'providers'] });
			toast.success(mi.routesSaved);
		},
		onError: (e) => toast.error(errorMessage(e))
	}));

	beforeNavigate(({ cancel, type }) => {
		if (dirty && !save.isPending && (type === 'leave' || !confirm(m.settings.leave))) cancel();
	});

	function noteOf(id: string): string {
		const p = providerOf(id);
		return p && !p.sandbox ? mi.activeOnly(p.name) : mi.shownInStore;
	}

	/** A new provider starts with its only method on; the rest depends on the account. */
	function route(kind: string, provider: string) {
		if (!form) return;
		form.routes[kind] = provider;
		const list = methodsOf(kind, provider);
		if (list.length === 1) toggle(qualified(provider, list[0].code), true);
	}

	function toggle(q: string, on: boolean) {
		if (!form) return;
		const rest = form.methods.filter((x) => x !== q);
		form.methods = on ? [...rest, q] : rest;
	}

	const option =
		'flex min-h-11 cursor-pointer items-start gap-3 rounded-md border px-3 py-2.5 text-sm transition-colors hover:bg-muted/50 has-checked:border-primary has-checked:bg-primary/5';
</script>

<SettingsCard
	id="sec-payment-routes"
	icon={WalletCardsIcon}
	title={mi.paymentRoutesTitle}
	help={mi.paymentRoutesHelp}
>
	{#if loaded.error}
		<p class="text-sm text-destructive">{errorMessage(loaded.error)}</p>
	{:else if !form || !loaded.list}
		<Skeleton class="h-48 w-full" />
	{:else}
		<form
			onsubmit={(e) => {
				e.preventDefault();
				if (form) save.mutate(form);
			}}
		>
			{#if hostedBy.length > 0 || form.hosted}
				<fieldset class="mb-5">
					<legend class="mb-2 text-sm font-medium">{mi.where}</legend>
					<div class="grid gap-2 sm:grid-cols-2">
						<label class={option}>
							<input
								type="radio"
								class="mt-0.5 size-4 shrink-0 accent-primary"
								value=""
								bind:group={form.hosted}
							/>
							<span>
								<span class="block font-medium">{mi.inStore}</span>
								<span class="text-xs text-muted-foreground">{mi.inStoreHelp}</span>
							</span>
						</label>
						{#each hostedBy as p (p.id)}
							<label class={option}>
								<input
									type="radio"
									class="mt-0.5 size-4 shrink-0 accent-primary"
									value={p.id}
									bind:group={form.hosted}
								/>
								<span>
									<span class="block font-medium">{mi.hosted(p.name)}</span>
									<span class="text-xs text-muted-foreground">{mi.hostedHelp(p.name)}</span>
								</span>
							</label>
						{/each}
					</div>
				</fieldset>
			{/if}

			{#if !form.hosted}
				{#if kinds.length === 0}
					<p class="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
						{mi.noneConnected}
					</p>
				{:else}
					<ul class="divide-y rounded-lg border">
						{#each kinds as kind (kind)}
							<li class="grid items-start gap-x-6 gap-y-3 p-4 md:grid-cols-[14rem_minmax(0,1fr)]">
								<div class="space-y-1.5">
									<Label for="route-{kind}">{mi.kinds[kind]}</Label>
									<select
										id="route-{kind}"
										value={form.routes[kind]}
										onchange={(e) => route(kind, e.currentTarget.value)}
										class="{nativeSelect} w-full"
									>
										<option value="">{mi.off}</option>
										{#each choices(providers, 'payment', kind) as p (p.id)}
											<option value={p.id}>{p.name}</option>
										{/each}
									</select>
								</div>
								{#if form.routes[kind]}
									<fieldset class="min-w-0">
										<legend class="mb-1.5 text-xs text-muted-foreground">
											{#if lacking.includes(kind)}
												<span class="font-medium text-destructive">{mi.needMethod}</span>
											{:else}
												{noteOf(form.routes[kind])}
											{/if}
										</legend>
										<div class="grid grid-cols-2 gap-x-4 gap-y-1 sm:grid-cols-3 xl:grid-cols-4">
											{#each methodsOf(kind, form.routes[kind]) as a (a.code)}
												<label class="flex min-h-9 cursor-pointer items-center gap-2.5 text-sm">
													<input
														type="checkbox"
														class="size-4 shrink-0 accent-primary"
														checked={form.methods.includes(qualified(a.provider, a.code))}
														onchange={(e) =>
															toggle(qualified(a.provider, a.code), e.currentTarget.checked)}
													/>
													{kind === 'card'
														? mi.kinds.card
														: a.name.replace(/ Virtual Account$/, '')}
												</label>
											{/each}
										</div>
									</fieldset>
								{/if}
							</li>
						{/each}
					</ul>
				{/if}
				{#if nothingOn}
					<p class="mt-3 text-sm text-warning-text">{mi.nothingOn}</p>
				{/if}
			{/if}
			<RoutesFooter
				{dirty}
				saving={save.isPending}
				blocked={lacking.length > 0}
				ondiscard={() => (form = loaded.routes ? paymentForm(loaded.routes) : null)}
			/>
		</form>
	{/if}
</SettingsCard>
