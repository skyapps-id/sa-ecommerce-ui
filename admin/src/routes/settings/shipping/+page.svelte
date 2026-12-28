<script lang="ts">
	import { createMutation, createQuery, useQueryClient } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import BikeIcon from '@lucide/svelte/icons/bike';
	import FlaskConicalIcon from '@lucide/svelte/icons/flask-conical';
	import MapPinIcon from '@lucide/svelte/icons/map-pin';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import StoreIcon from '@lucide/svelte/icons/store';
	import Trash2Icon from '@lucide/svelte/icons/trash-2';
	import TruckIcon from '@lucide/svelte/icons/truck';
	import type { ShippingSettings } from '@sa-ecommerce/api';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import { Switch } from '#lib/components/ui/switch/index.js';
	import { Textarea } from '#lib/components/ui/textarea/index.js';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import MapPicker from '#lib/components/settings/MapPicker.svelte';
	import RegionSelect from '#lib/components/settings/RegionSelect.svelte';
	import { api, ApiError, errorMessage, fieldErrors } from '#lib/api.js';
	import { t } from '#lib/i18n/locale.svelte.js';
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
	const settingsQ = createQuery(() => ({
		queryKey: ['settings', 'shipping'],
		queryFn: () => api.admin.settings.shipping()
	}));

	// The form starts from the saved settings, and again after each save.
	let form = $state<ShippingForm | null>(null);
	let loadedFrom: ShippingSettings | undefined;
	$effect(() => {
		const s = settingsQ.data;
		if (s && s !== loadedFrom) {
			loadedFrom = s;
			form = formOf(s);
		}
	});

	let originCenter = $state<[number, number] | null>(null);

	let errors = $state<Record<string, string>>({});
	const err = (key: string) => (errors[key] ? errorText(key, errors[key], ms.errors) : undefined);

	const save = createMutation(() => ({
		mutationFn: (f: ShippingForm) => api.admin.settings.saveShipping(inputOf(f)),
		onSuccess: (data) => {
			errors = {};
			queryClient.setQueryData(['settings', 'shipping'], data);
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

	const providerName = $derived(settingsQ.data?.provider ?? '');
	const isSandbox = $derived(providerName === 'sandbox');
</script>

<PageHeader title={ms.title} description={ms.description} />

{#if settingsQ.isPending || (settingsQ.data && !form)}
	<div class="mt-6 space-y-4">
		{#each { length: 3 }, i (i)}
			<Skeleton class="h-48 w-full rounded-xl" />
		{/each}
	</div>
{:else if settingsQ.isError}
	<div class="mt-6 rounded-xl border border-destructive/30 bg-destructive/5 p-6 text-sm">
		<p class="text-destructive">{errorMessage(settingsQ.error)}</p>
		<Button variant="outline" class="mt-3" onclick={() => settingsQ.refetch()}>
			{m.common.retry}
		</Button>
	</div>
{:else if form}
	<form
		class="mt-6 space-y-6 pb-24"
		onsubmit={(e) => {
			e.preventDefault();
			if (form) save.mutate(form);
		}}
		novalidate
	>
		<!-- Ship-from address -->
		<section class="rounded-xl border bg-card p-5 sm:p-6" aria-labelledby="sec-origin">
			{@render heading('sec-origin', MapPinIcon, ms.originTitle, ms.originHelp)}
			<div class="mt-5 grid gap-4 sm:grid-cols-2">
				{@render field('origin-contact', ms.contactName, 'origin.contact_name')}
				{@render field('origin-phone', ms.phone, 'origin.phone')}
				<div class="space-y-1.5 sm:col-span-2">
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
				<div class="space-y-1.5 sm:col-span-2">
					<Label for="origin-line">{ms.addressLine}</Label>
					<Input
						id="origin-line"
						bind:value={form.origin.address_line}
						maxlength={200}
						aria-invalid={!!err('origin.address_line')}
					/>
					{@render fieldError('origin-line', 'origin.address_line')}
				</div>
				<div class="space-y-1.5">
					<Label for="origin-postal">{ms.postalCode}</Label>
					<Input
						id="origin-postal"
						bind:value={form.origin.postal_code}
						inputmode="numeric"
						maxlength={5}
						class="font-mono"
						aria-invalid={!!err('origin.postal_code')}
					/>
					{@render fieldError('origin-postal', 'origin.postal_code')}
				</div>
				<div class="sm:col-span-2">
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
		<section class="rounded-xl border bg-card p-5 sm:p-6" aria-labelledby="sec-couriers">
			{@render heading('sec-couriers', TruckIcon, ms.couriersTitle, ms.couriersHelp(providerName))}
			{#if isSandbox}
				<p
					class="mt-4 flex items-start gap-2 rounded-md bg-amber-500/10 px-3 py-2 text-sm text-amber-800 dark:text-amber-300"
				>
					<FlaskConicalIcon class="mt-0.5 size-4 shrink-0" aria-hidden="true" />
					<span><strong>{ms.sandbox}.</strong> {ms.sandboxHelp}</span>
				</p>
			{/if}
			<div class="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
				{#each settingsQ.data?.couriers ?? [] as c (c.code)}
					<label
						class="flex min-h-11 cursor-pointer items-center gap-3 rounded-md border px-3 py-2 text-sm transition-colors hover:bg-muted/50 has-checked:border-primary has-checked:bg-primary/5"
					>
						<input
							type="checkbox"
							class="size-4 accent-primary"
							checked={form.enabled_couriers.includes(c.code)}
							onchange={(e) => toggleCourier(c.code, e.currentTarget.checked)}
						/>
						<span class="font-medium">{c.name}</span>
						<span class="ml-auto font-mono text-xs text-muted-foreground">{c.code}</span>
					</label>
				{/each}
			</div>
		</section>

		<!-- Store courier -->
		<section class="rounded-xl border bg-card p-5 sm:p-6" aria-labelledby="sec-store">
			<div class="flex items-start justify-between gap-4">
				{@render heading('sec-store', BikeIcon, ms.storeTitle, ms.storeHelp)}
				<div class="flex shrink-0 items-center gap-2">
					<Label for="store-enabled" class="text-sm">{ms.enabled}</Label>
					<Switch id="store-enabled" bind:checked={form.store.enabled} />
				</div>
			</div>
			<div class="mt-5 grid gap-4 sm:grid-cols-2">
				<div class="space-y-1.5">
					<Label for="store-name">{ms.storeName}</Label>
					<Input
						id="store-name"
						bind:value={form.store.name}
						maxlength={100}
						aria-invalid={!!err('store_courier.name')}
					/>
					{@render fieldError('store-name', 'store_courier.name')}
				</div>
				<div class="space-y-1.5">
					<Label for="store-weight">{ms.maxWeight}</Label>
					<Input
						id="store-weight"
						bind:value={form.store.max_weight_gram}
						inputmode="numeric"
						class="font-mono"
						aria-describedby="store-weight-help"
						aria-invalid={!!err('store_courier.max_weight_gram')}
					/>
					<p id="store-weight-help" class="text-xs text-muted-foreground">{ms.maxWeightHelp}</p>
					{@render fieldError('store-weight', 'store_courier.max_weight_gram')}
				</div>
			</div>

			<div class="mt-6 flex flex-wrap items-end justify-between gap-2">
				<div>
					<h3 class="text-sm font-semibold">{ms.zones}</h3>
					<p class="text-xs text-muted-foreground">{ms.zonesHelp}</p>
				</div>
				<Button
					type="button"
					variant="outline"
					size="sm"
					disabled={form.store.zones.length >= MAX_ZONES}
					onclick={() => form?.store.zones.push(newZone())}
				>
					<PlusIcon aria-hidden="true" />{ms.addZone}
				</Button>
			</div>
			{@render fieldError('store-zones', 'store_courier.zones')}

			{#if form.store.zones.length === 0}
				<p
					class="mt-3 rounded-md border border-dashed p-4 text-center text-sm text-muted-foreground"
				>
					{ms.noZones}
				</p>
			{:else}
				<ol class="mt-3 space-y-3">
					{#each form.store.zones as z, i (z.key)}
						<li class="rounded-lg border bg-muted/20 p-3">
							<div class="flex items-center justify-between gap-2">
								<span class="text-xs font-medium text-muted-foreground">
									{ms.zoneArea}
									{i + 1}
								</span>
								<Button
									type="button"
									variant="ghost"
									size="icon"
									class="size-8 text-muted-foreground hover:text-destructive"
									aria-label={ms.removeZone(i + 1)}
									onclick={() => form?.store.zones.splice(i, 1)}
								>
									<Trash2Icon aria-hidden="true" />
								</Button>
							</div>
							<div class="mt-1">
								<RegionSelect
									id="zone-{z.key}"
									bind:value={z.region_code}
									invalid={!!err(`${zone(i)}.region_code`)}
								/>
								{@render fieldError(`zone-${z.key}-region`, `${zone(i)}.region_code`)}
							</div>
							<div class="mt-3 grid grid-cols-2 gap-3 sm:max-w-md">
								<div class="space-y-1.5">
									<Label for="zone-{z.key}-price" class="text-xs">{ms.zonePrice}</Label>
									<Input
										id="zone-{z.key}-price"
										bind:value={z.price}
										inputmode="numeric"
										placeholder="0"
										class="font-mono"
										aria-invalid={!!err(`${zone(i)}.price`)}
									/>
								</div>
								<div class="space-y-1.5">
									<Label for="zone-{z.key}-etd" class="text-xs">{ms.zoneEtd}</Label>
									<Input
										id="zone-{z.key}-etd"
										bind:value={z.etd}
										maxlength={30}
										placeholder={ms.zoneEtdPlaceholder}
										aria-invalid={!!err(`${zone(i)}.etd`)}
									/>
								</div>
							</div>
							{@render fieldError(`zone-${z.key}-price`, `${zone(i)}.price`)}
							{@render fieldError(`zone-${z.key}-etd`, `${zone(i)}.etd`)}
						</li>
					{/each}
				</ol>
			{/if}
		</section>

		<!-- Store pick-up -->
		<section class="rounded-xl border bg-card p-5 sm:p-6" aria-labelledby="sec-pickup">
			<div class="flex items-start justify-between gap-4">
				{@render heading('sec-pickup', StoreIcon, ms.pickupTitle, ms.pickupHelp)}
				<div class="flex shrink-0 items-center gap-2">
					<Label for="pickup-enabled" class="text-sm">{ms.enabled}</Label>
					<Switch id="pickup-enabled" bind:checked={form.pickup.enabled} />
				</div>
			</div>
			<div class="mt-5 grid gap-4 sm:grid-cols-2">
				<div class="space-y-1.5">
					<Label for="pickup-name">{ms.pickupName}</Label>
					<Input
						id="pickup-name"
						bind:value={form.pickup.name}
						maxlength={100}
						aria-invalid={!!err('pickup.name')}
					/>
					{@render fieldError('pickup-name', 'pickup.name')}
				</div>
				<div class="space-y-1.5">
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
				<div class="space-y-1.5 sm:col-span-2">
					<Label for="pickup-address">{ms.pickupAddress}</Label>
					<Textarea
						id="pickup-address"
						bind:value={form.pickup.address}
						rows={2}
						maxlength={200}
						aria-invalid={!!err('pickup.address')}
					/>
					{@render fieldError('pickup-address', 'pickup.address')}
				</div>
				<div class="space-y-1.5 sm:col-span-2">
					<Label for="pickup-instructions">{ms.pickupInstructions}</Label>
					<Textarea
						id="pickup-instructions"
						bind:value={form.pickup.instructions}
						rows={2}
						maxlength={300}
						aria-invalid={!!err('pickup.instructions')}
					/>
					{@render fieldError('pickup-instructions', 'pickup.instructions')}
				</div>
			</div>
		</section>

		<!-- Always in reach on a long page. -->
		<div
			class="sticky bottom-0 z-10 -mx-4 flex justify-end border-t bg-background/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6"
		>
			<Button type="submit" disabled={save.isPending} class="max-sm:w-full sm:min-w-40">
				{save.isPending ? m.common.saving : m.common.save}
			</Button>
		</div>
	</form>
{/if}

{#snippet heading(id: string, Icon: typeof MapPinIcon, title: string, help: string)}
	<div class="flex items-start gap-3">
		<span class="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
			<Icon class="size-5" aria-hidden="true" />
		</span>
		<div>
			<h2 {id} class="flex items-center gap-2 font-semibold">
				{title}
				{#if id === 'sec-couriers' && providerName}
					<Badge variant="outline" class="font-mono text-xs">{providerName}</Badge>
				{/if}
			</h2>
			<p class="text-sm text-muted-foreground">{help}</p>
		</div>
	</div>
{/snippet}

{#snippet field(id: string, label: string, key: 'origin.contact_name' | 'origin.phone')}
	<div class="space-y-1.5">
		<Label for={id}>{label}</Label>
		{#if key === 'origin.contact_name'}
			<Input
				{id}
				bind:value={form!.origin.contact_name}
				maxlength={100}
				aria-invalid={!!err(key)}
			/>
		{:else}
			<Input
				{id}
				bind:value={form!.origin.phone}
				type="tel"
				inputmode="tel"
				maxlength={20}
				aria-invalid={!!err(key)}
			/>
		{/if}
		{@render fieldError(id, key)}
	</div>
{/snippet}

{#snippet fieldError(id: string, key: string)}
	{#if err(key)}
		<p id="{id}-error" class="mt-1 text-xs text-destructive">{err(key)}</p>
	{/if}
{/snippet}
