<script lang="ts">
	import { untrack } from 'svelte';
	import { createMutation, createQuery, useQueryClient } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import { beforeNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import { useBranches } from '#lib/branches.svelte.js';
	import { nativeSelect } from '#lib/stock.js';
	import BikeIcon from '@lucide/svelte/icons/bike';
	import ClockIcon from '@lucide/svelte/icons/clock';
	import FlaskConicalIcon from '@lucide/svelte/icons/flask-conical';
	import MapPinIcon from '@lucide/svelte/icons/map-pin';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import StoreIcon from '@lucide/svelte/icons/store';
	import Trash2Icon from '@lucide/svelte/icons/trash-2';
	import TruckIcon from '@lucide/svelte/icons/truck';
	import type { ShippingSettings } from '@sa-ecommerce/api';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { Label } from '@sa-ecommerce/ui/components/ui/label/index.js';
	import { Skeleton } from '@sa-ecommerce/ui/components/ui/skeleton/index.js';
	import { Switch } from '@sa-ecommerce/ui/components/ui/switch/index.js';
	import { Textarea } from '@sa-ecommerce/ui/components/ui/textarea/index.js';
	import MapPicker from '@sa-ecommerce/ui/components/map/MapPicker.svelte';
	import SaveBar from '#lib/components/settings/SaveBar.svelte';
	import ShippingRoutes from '#lib/components/settings/ShippingRoutes.svelte';
	import ProviderCards from '#lib/components/settings/ProviderCards.svelte';
	import RegionSelect from '#lib/components/settings/RegionSelect.svelte';
	import { api, ApiError, errorMessage, fieldErrors } from '@sa-ecommerce/ui/api.js';
	import { t } from '#lib/i18n/locale.svelte.js';
	import { may } from '#lib/session.svelte.js';
	import { qualified } from '#lib/integrations.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';
	import {
		errorText,
		formOf,
		inputOf,
		MAX_ZONES,
		newZone,
		type ShippingForm
	} from '#lib/shipping.js';

	const m = $derived(t());
	const ms = $derived(m.shipping);

	const queryClient = useQueryClient();
	// Every branch has its own address, areas and pick-up.
	const branches = useBranches();
	let chosenBranch = $state(page.url.searchParams.get('branch') ?? '');
	const branchId = $derived(chosenBranch || branches.current);
	const settingsQ = createQuery(() => ({
		queryKey: ['settings', 'shipping', branchId],
		queryFn: () => api.admin.branches.shipping(branchId),
		enabled: !!branchId
	}));

	// The form starts from the saved settings, and again after each save.
	let form = $state<ShippingForm | null>(null);
	let loadedFrom: ShippingSettings | undefined;
	$effect(() => {
		const s = settingsQ.data;
		if (!s || s === loadedFrom) return;
		// Other couriers after a change of provider: keep what is being typed.
		const before = loadedFrom;
		loadedFrom = s;
		untrack(() => {
			const typing = form && before && JSON.stringify(inputOf(form)) !== text(before);
			if (!typing) form = formOf(s);
		});
	});

	const text = (s: ShippingSettings) => JSON.stringify(inputOf(formOf(s)));

	let originCenter = $state<[number, number] | null>(null);

	let errors = $state<Record<string, string>>({});
	const err = (key: string) => (errors[key] ? errorText(key, errors[key], ms.errors) : undefined);

	const save = createMutation(() => ({
		mutationFn: (f: ShippingForm) => api.admin.branches.saveShipping(branchId, inputOf(f)),
		onSuccess: (data) => {
			errors = {};
			form = formOf(data);
			queryClient.setQueryData(['settings', 'shipping', branchId], data);
			// The couriers count for all of them, and a branch shows its address.
			void queryClient.invalidateQueries({ queryKey: ['settings', 'shipping'] });
			void queryClient.invalidateQueries({ queryKey: ['branches'] });
			toast.success(ms.saved);
		},
		onError: (e) => {
			errors = fieldErrors(e);
			if (e instanceof ApiError && e.code === 'VALIDATION_FAILED' && Object.keys(errors).length) {
				toast.error(ms.failed);
				// Show the first field that needs a fix.
				requestAnimationFrame(() =>
					document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
				);
			} else {
				toast.error(errorMessage(e));
			}
		}
	}));

	function toggleCourier(code: string, on: boolean) {
		if (!form) return;
		form.enabled_couriers = on
			? [...form.enabled_couriers, code]
			: form.enabled_couriers.filter((c) => c !== code);
	}

	/** Field keys of zone i, as the server names them. */
	const zone = (i: number) => `store_courier.zones[${i}]`;
	/**
	 * Columns of the zones table on wide screens: #, area (2×2 selects), fee over ETD, remove.
	 * The area column is twice the fee column, so all six fields share one width.
	 */
	const zoneCols = 'xl:grid-cols-[1.75rem_minmax(0,2fr)_minmax(0,1fr)_2.25rem]';

	// Compared as the server would receive it, so row keys don't count.
	const savedInput = $derived(settingsQ.data ? text(settingsQ.data) : '');
	const dirty = $derived(!!form && JSON.stringify(inputOf(form)) !== savedInput);

	// Switching tabs is one click, so ask before dropping edits.
	beforeNavigate(({ cancel, type }) => {
		if (dirty && !save.isPending && (type === 'leave' || !confirm(m.settings.leave))) cancel();
	});

	function discard() {
		if (!settingsQ.data) return;
		form = formOf(settingsQ.data);
		errors = {};
	}

	function pickBranch(id: string) {
		if (dirty && !confirm(m.settings.leave)) return;
		form = null;
		loadedFrom = undefined;
		errors = {};
		chosenBranch = id;
	}

	/** Couriers of each provider in use, in the server's order. */
	const byProvider = $derived(
		Object.entries(Object.groupBy(settingsQ.data?.couriers ?? [], (c) => c.provider))
	);
	const names: Record<string, string> = { biteship: 'Biteship', kiriminaja: 'KiriminAja' };
	const chosen = (provider: string) =>
		form?.enabled_couriers.filter((c) => c.startsWith(`${provider}:`)).length ?? 0;

	const card = 'overflow-hidden rounded-xl border bg-card';
	const body = 'p-5 sm:p-6';
</script>

{#if may('integration.manage')}
	<div class="mb-6 space-y-6">
		<ProviderCards kind="shipping" />
		<ShippingRoutes />
	</div>
{/if}

{#if branches.many}
	<div class="mb-6 flex flex-wrap items-center gap-3 rounded-xl border bg-card p-4">
		<Label for="shipping-branch" class="font-semibold">{m.branches.shippingFor}</Label>
		<select
			id="shipping-branch"
			bind:value={() => branchId, pickBranch}
			disabled={save.isPending}
			class="{nativeSelect} w-full sm:w-72"
		>
			{#each branches.list as b (b.id)}<option value={b.id}>{b.name}</option>{/each}
		</select>
	</div>
{/if}

{#if settingsQ.isPending || (settingsQ.data && !form)}
	<div class="space-y-4">
		{#each { length: 3 }, i (i)}
			<Skeleton class="h-48 w-full rounded-xl" />
		{/each}
	</div>
{:else if settingsQ.isError}
	<div class="rounded-xl border border-destructive/30 bg-destructive/5 p-6 text-sm">
		<p class="text-destructive">{errorMessage(settingsQ.error)}</p>
		<Button variant="outline" class="mt-3" onclick={() => settingsQ.refetch()}>
			{m.common.retry}
		</Button>
	</div>
{:else if form}
	<form
		class="space-y-6"
		onsubmit={(e) => {
			e.preventDefault();
			if (form) save.mutate(form);
		}}
		novalidate
	>
		<!-- Ship-from address -->
		<section class={card} aria-labelledby="sec-origin">
			{@render heading('sec-origin', MapPinIcon, ms.originTitle, ms.originHelp)}
			<div class="{body} grid gap-x-4 gap-y-5 sm:grid-cols-4">
				<div class="space-y-2 sm:col-span-2">
					<Label for="origin-contact">{ms.contactName}</Label>
					<Input
						id="origin-contact"
						bind:value={form.origin.contact_name}
						maxlength={100}
						autocomplete="name"
						aria-invalid={!!err('origin.contact_name')}
					/>
					{@render fieldError('origin-contact', 'origin.contact_name')}
				</div>
				<div class="space-y-2 sm:col-span-2">
					<Label for="origin-phone">{ms.phone}</Label>
					<Input
						id="origin-phone"
						bind:value={form.origin.phone}
						type="tel"
						inputmode="tel"
						maxlength={20}
						autocomplete="tel"
						aria-invalid={!!err('origin.phone')}
					/>
					{@render fieldError('origin-phone', 'origin.phone')}
				</div>
				<div class="space-y-2 sm:col-span-4">
					<Label for="origin-region">{ms.region}</Label>
					<RegionSelect
						id="origin-region"
						bind:value={form.origin.region_code}
						bind:center={originCenter}
						village
						invalid={!!err('origin.region_code')}
						describedby={err('origin.region_code') ? 'origin-region-error' : undefined}
						onvillage={(v) => {
							if (form && v.postal_code) form.origin.postal_code = v.postal_code;
						}}
					/>
					{@render fieldError('origin-region', 'origin.region_code')}
				</div>
				<div class="space-y-2 sm:col-span-3">
					<Label for="origin-line">{ms.addressLine}</Label>
					<Input
						id="origin-line"
						bind:value={form.origin.address_line}
						maxlength={200}
						autocomplete="street-address"
						aria-invalid={!!err('origin.address_line')}
					/>
					{@render fieldError('origin-line', 'origin.address_line')}
				</div>
				<div class="space-y-2">
					<Label for="origin-postal">{ms.postalCode}</Label>
					<Input
						id="origin-postal"
						bind:value={form.origin.postal_code}
						inputmode="numeric"
						maxlength={5}
						autocomplete="postal-code"
						class="tabular-nums"
						aria-invalid={!!err('origin.postal_code')}
					/>
					{@render fieldError('origin-postal', 'origin.postal_code')}
				</div>
				<div class="sm:col-span-4">
					<MapPicker
						id="origin-pin"
						bind:latitude={form.origin.latitude}
						bind:longitude={form.origin.longitude}
						center={originCenter}
						required={!!form.origin.region_code}
						error={err('origin.latitude') ?? err('origin.longitude')}
					/>
				</div>
			</div>
		</section>

		<!-- Carrier couriers -->
		<section class={card} aria-labelledby="sec-couriers">
			{@render heading('sec-couriers', TruckIcon, ms.couriersTitle, ms.couriersHelp)}
			<div class="{body} space-y-4">
				{#if branches.many}
					<p class="text-sm text-muted-foreground">{m.branches.couriersShared}</p>
				{/if}
				{#each byProvider as [provider, couriers] (provider)}
					<fieldset>
						<legend class="mb-2 flex w-full flex-wrap items-baseline gap-x-2 text-sm">
							<span class="font-medium">{names[provider] ?? ms.sandbox}</span>
							<span class="text-xs text-muted-foreground">
								{chosen(provider)
									? m.integrations.someCouriers(chosen(provider))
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
										checked={form.enabled_couriers.includes(qualified(provider, c.code))}
										onchange={(e) =>
											toggleCourier(qualified(provider, c.code), e.currentTarget.checked)}
									/>
									<span class="min-w-0 truncate font-medium">{c.name}</span>
									<span class="ml-auto font-mono text-xs text-muted-foreground">{c.code}</span>
								</label>
							{/each}
						</div>
					</fieldset>
				{:else}
					<p class="text-sm text-muted-foreground">{ms.noCouriers}</p>
				{/each}
			</div>
		</section>

		<!-- Store courier -->
		<section class={card} aria-labelledby="sec-store">
			{@render heading('sec-store', BikeIcon, ms.storeTitle, ms.storeHelp, 'store')}
			<div class="{body} space-y-6">
				<div class="grid gap-x-4 gap-y-5 sm:grid-cols-4">
					<div class="space-y-2 sm:col-span-2">
						<Label for="store-name">{ms.storeName}</Label>
						<Input
							id="store-name"
							bind:value={form.store.name}
							maxlength={100}
							aria-invalid={!!err('store_courier.name')}
						/>
						{@render fieldError('store-name', 'store_courier.name')}
					</div>
					<div class="space-y-2 sm:col-span-2">
						<Label for="store-weight">{ms.maxWeight}</Label>
						<div class="relative">
							<Input
								id="store-weight"
								bind:value={form.store.max_weight_gram}
								inputmode="numeric"
								class="pr-16 tabular-nums"
								aria-describedby="store-weight-help"
								aria-invalid={!!err('store_courier.max_weight_gram')}
							/>
							<span
								class="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-muted-foreground"
								aria-hidden="true"
							>
								{ms.gram}
							</span>
						</div>
						<p id="store-weight-help" class="text-xs text-muted-foreground">{ms.maxWeightHelp}</p>
						{@render fieldError('store-weight', 'store_courier.max_weight_gram')}
					</div>
				</div>

				<div class="border-t pt-5">
					<div class="flex flex-wrap items-start justify-between gap-3">
						<div class="min-w-0 flex-1 basis-60">
							<h3 class="text-sm font-semibold">
								{ms.zones}
								<span class="ml-1 font-normal text-muted-foreground tabular-nums">
									({form.store.zones.length})
								</span>
							</h3>
							<p class="mt-0.5 text-xs text-muted-foreground">{ms.zonesHelp}</p>
						</div>
						<Button
							type="button"
							variant="outline"
							size="sm"
							class="max-sm:w-full"
							disabled={form.store.zones.length >= MAX_ZONES}
							onclick={() => form?.store.zones.push(newZone())}
						>
							<PlusIcon aria-hidden="true" />{ms.addZone}
						</Button>
					</div>
					{@render fieldError('store-zones', 'store_courier.zones')}

					{#if form.store.zones.length === 0}
						<p
							class="mt-4 rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground"
						>
							{ms.noZones}
						</p>
					{:else}
						<!-- Wide screens: one table, the labels in its header. Narrow: a card per area. -->
						<div class="mt-4 overflow-hidden rounded-lg border">
							<div
								class="hidden gap-3 border-b bg-muted/40 px-4 py-2 text-xs font-medium text-muted-foreground xl:grid {zoneCols}"
								aria-hidden="true"
							>
								<span class="text-center">#</span>
								<span>{ms.zoneArea}</span>
								<span>{ms.zonePrice} · {ms.zoneEtd}</span>
							</div>
							<ol class="divide-y">
								{#each form.store.zones as z, i (z.key)}
									<li
										class="grid grid-cols-[1.75rem_minmax(0,1fr)_2.25rem] items-center gap-3 p-4 xl:items-start {zoneCols}"
									>
										<span
											class="col-start-1 row-start-1 grid size-7 place-items-center rounded-full bg-primary/10 text-xs font-semibold text-primary tabular-nums xl:mt-1.5"
										>
											{i + 1}
										</span>
										<span class="col-start-2 row-start-1 text-sm font-medium xl:hidden">
											{ms.zoneArea}
											{i + 1}
										</span>
										<Button
											type="button"
											variant="ghost"
											size="icon"
											class="col-start-3 row-start-1 size-9 justify-self-end text-muted-foreground hover:text-destructive xl:col-start-4 xl:mt-0.5"
											aria-label={ms.removeZone(i + 1)}
											onclick={() => form?.store.zones.splice(i, 1)}
										>
											<Trash2Icon aria-hidden="true" />
										</Button>
										<div class="col-span-3 xl:col-span-1 xl:col-start-2 xl:row-start-1">
											<RegionSelect
												id="zone-{z.key}"
												class="xl:grid-cols-2"
												bind:value={z.region_code}
												invalid={!!err(`${zone(i)}.region_code`)}
											/>
											{@render fieldError(`zone-${z.key}-region`, `${zone(i)}.region_code`)}
										</div>
										<div
											class="col-span-3 grid grid-cols-2 gap-2 xl:col-span-1 xl:col-start-3 xl:row-start-1 xl:grid-cols-1"
										>
											<div class="space-y-1.5">
												<Label
													for="zone-{z.key}-price"
													class="text-xs text-muted-foreground xl:sr-only"
												>
													{ms.zonePrice}
												</Label>
												<div class="relative">
													<span
														class="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-muted-foreground"
														aria-hidden="true"
													>
														Rp
													</span>
													<Input
														id="zone-{z.key}-price"
														bind:value={z.price}
														inputmode="numeric"
														placeholder="0"
														class="pl-9 tabular-nums"
														aria-invalid={!!err(`${zone(i)}.price`)}
													/>
												</div>
												{@render fieldError(`zone-${z.key}-price`, `${zone(i)}.price`)}
											</div>
											<div class="space-y-1.5">
												<Label
													for="zone-{z.key}-etd"
													class="text-xs text-muted-foreground xl:sr-only"
												>
													{ms.zoneEtd}
												</Label>
												<div class="relative">
													<ClockIcon
														class="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
														aria-hidden="true"
													/>
													<Input
														id="zone-{z.key}-etd"
														bind:value={z.etd}
														maxlength={30}
														placeholder={ms.zoneEtdPlaceholder}
														class="pl-9"
														aria-invalid={!!err(`${zone(i)}.etd`)}
													/>
												</div>
												{@render fieldError(`zone-${z.key}-etd`, `${zone(i)}.etd`)}
											</div>
										</div>
									</li>
								{/each}
							</ol>
						</div>
					{/if}
				</div>

				<div class="border-t pt-5">
					<div class="flex items-start justify-between gap-4">
						<div class="min-w-0">
							<Label for="cod-enabled" class="font-semibold">{ms.cod}</Label>
							<p class="mt-0.5 text-xs text-muted-foreground">{ms.codHelp}</p>
						</div>
						<Switch id="cod-enabled" bind:checked={form.store.cod.enabled} />
					</div>
					{#if form.store.cod.enabled}
						<div class="mt-4 grid gap-x-4 gap-y-5 sm:grid-cols-2">
							<div class="space-y-2">
								<Label for="cod-max">{ms.codMax}</Label>
								<div class="relative">
									<span
										class="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-muted-foreground"
										aria-hidden="true"
									>
										Rp
									</span>
									<Input
										id="cod-max"
										bind:value={form.store.cod.max_total}
										inputmode="numeric"
										class="pl-9 tabular-nums"
										aria-describedby="cod-max-help"
										aria-invalid={!!err('store_courier.cod.max_total')}
									/>
								</div>
								<p id="cod-max-help" class="text-xs text-muted-foreground">{ms.codMaxHelp}</p>
								{@render fieldError('cod-max', 'store_courier.cod.max_total')}
							</div>
							<div class="space-y-2">
								<span class="block text-sm leading-none font-medium">{ms.codGuest}</span>
								<label
									class="flex h-9 cursor-pointer items-center justify-between gap-3 rounded-md border px-3 text-sm"
								>
									{ms.codGuestAllow}
									<Switch bind:checked={form.store.cod.guest_allowed} />
								</label>
								<p class="text-xs text-muted-foreground">{ms.codGuestHelp}</p>
							</div>
						</div>
					{/if}
				</div>
			</div>
		</section>

		<!-- Store pick-up -->
		<section class={card} aria-labelledby="sec-pickup">
			{@render heading('sec-pickup', StoreIcon, ms.pickupTitle, ms.pickupHelp, 'pickup')}
			<div class="{body} grid gap-x-4 gap-y-5 sm:grid-cols-2">
				<div class="space-y-2">
					<Label for="pickup-name">{ms.pickupName}</Label>
					<Input
						id="pickup-name"
						bind:value={form.pickup.name}
						maxlength={100}
						aria-invalid={!!err('pickup.name')}
					/>
					{@render fieldError('pickup-name', 'pickup.name')}
				</div>
				<div class="space-y-2">
					<Label for="pickup-hours">{ms.pickupHours}</Label>
					<Input
						id="pickup-hours"
						bind:value={form.pickup.hours}
						maxlength={100}
						placeholder={ms.pickupHoursPlaceholder}
						aria-invalid={!!err('pickup.hours')}
					/>
					{@render fieldError('pickup-hours', 'pickup.hours')}
				</div>
				<div class="space-y-2">
					<Label for="pickup-address">{ms.pickupAddress}</Label>
					<Textarea
						id="pickup-address"
						bind:value={form.pickup.address}
						rows={3}
						maxlength={200}
						class="resize-none"
						aria-invalid={!!err('pickup.address')}
					/>
					{@render fieldError('pickup-address', 'pickup.address')}
				</div>
				<div class="space-y-2">
					<Label for="pickup-instructions">{ms.pickupInstructions}</Label>
					<Textarea
						id="pickup-instructions"
						bind:value={form.pickup.instructions}
						rows={3}
						maxlength={300}
						class="resize-none"
						aria-invalid={!!err('pickup.instructions')}
					/>
					{@render fieldError('pickup-instructions', 'pickup.instructions')}
				</div>
			</div>
		</section>

		<SaveBar {dirty} saving={save.isPending} ondiscard={discard} />
	</form>
{/if}

{#snippet heading(
	id: string,
	Icon: typeof MapPinIcon,
	title: string,
	help: string,
	toggle?: 'store' | 'pickup'
)}
	<header
		class="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-0.5 border-b px-5 py-4 sm:px-6"
	>
		<span
			class="row-span-2 grid size-10 place-items-center self-start rounded-lg bg-primary/10 text-primary"
		>
			<Icon class="size-5" aria-hidden="true" />
		</span>
		<h2 {id} class="flex min-w-0 items-center gap-2 font-semibold">
			<span class="truncate">{title}</span>
		</h2>
		{#if toggle && form}
			<div class="flex items-center gap-2">
				<Label
					for="{toggle}-enabled"
					class={cn('text-sm', !form[toggle].enabled && 'text-muted-foreground')}
				>
					{form[toggle].enabled ? m.common.active : m.common.inactive}
				</Label>
				<Switch id="{toggle}-enabled" bind:checked={form[toggle].enabled} />
			</div>
		{:else}
			<span></span>
		{/if}
		<p class="col-span-2 col-start-2 text-sm text-muted-foreground">{help}</p>
	</header>
{/snippet}

{#snippet fieldError(id: string, key: string)}
	{#if err(key)}
		<p id="{id}-error" class="mt-1 text-xs text-destructive">{err(key)}</p>
	{/if}
{/snippet}
