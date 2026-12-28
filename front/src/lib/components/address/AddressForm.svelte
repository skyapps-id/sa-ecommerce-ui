<script lang="ts">
	import { untrack } from 'svelte';
	import { enhance } from '$app/forms';
	import type { Region } from '@sa-ecommerce/api';
	import FormAlert from '#lib/components/form/FormAlert.svelte';
	import FormField from '#lib/components/form/FormField.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { t } from '#lib/i18n/page.js';
	import { cn } from '#lib/utils.js';
	import type { AddressValues } from '#lib/address.js';
	import BedDouble from '@lucide/svelte/icons/bed-double';
	import Building from '@lucide/svelte/icons/building';
	import Building2 from '@lucide/svelte/icons/building-2';
	import House from '@lucide/svelte/icons/house';
	import LoaderCircle from '@lucide/svelte/icons/loader-circle';
	import { labelKind } from '#lib/address.js';
	import MapPicker from './MapPicker.svelte';
	import RegionPicker from './RegionPicker.svelte';

	interface Props {
		/** The address being edited; empty for a new one. */
		addressId: string;
		/** What to show: the saved address, or what was typed before a failed save. */
		values?: AddressValues;
		/** Translated error text for a field, if the last save failed on it. */
		err: (field: string) => string | undefined;
		/** Error code of the last failed save. */
		code?: string;
		/** Offer "make default" (not for the default itself, nor the first address). */
		offerDefault: boolean;
		defaultChecked: boolean;
		oncancel: () => void;
	}

	let { addressId, values, err, code, offerDefault, defaultChecked, oncancel }: Props = $props();

	const m = $derived(t().addresses);

	// The form's own state starts from the props; the component is rebuilt for
	// each address, so it never needs to follow them afterwards.
	const start = untrack(() => values);
	let label = $state(start?.label ?? '');
	let regionCode = $state(start?.region_code ?? '');
	let postalCode = $state(start?.postal_code ?? '');
	let latitude = $state(start?.latitude ?? '');
	let longitude = $state(start?.longitude ?? '');
	let center = $state<[number, number] | null>(null);
	let busy = $state(false);

	function regionChosen(village: Region, city: Region | undefined, picked: boolean) {
		if (picked) postalCode = village.postal_code ?? '';
		if (city?.latitude != null && city.longitude != null) center = [city.latitude, city.longitude];
	}
</script>

<form
	method="post"
	action="?/save"
	class="px-4 pt-4 sm:px-6 sm:pt-5"
	{@attach enhance(() => {
		busy = true;
		return async ({ update }) => {
			await update({ reset: false });
			busy = false;
		};
	})}
>
	<input type="hidden" name="id" value={addressId} />
	<FormAlert {code} />

	<section class="space-y-4" aria-labelledby="addr-sec-recipient">
		<h3 id="addr-sec-recipient" class="text-base font-semibold">{m.sectionRecipient}</h3>
		<div class="grid gap-4 sm:grid-cols-2 [&>*]:min-w-0">
			<FormField
				id="addr-recipient"
				name="recipient_name"
				label={m.recipientName}
				value={values?.recipient_name}
				autocomplete="name"
				maxlength={100}
				required
				error={err('recipient_name')}
			/>
			<FormField
				id="addr-phone"
				name="phone"
				type="tel"
				label={m.phone}
				value={values?.phone}
				autocomplete="tel"
				inputmode="tel"
				maxlength={20}
				required
				error={err('phone')}
			/>
		</div>
	</section>

	<section class="mt-6 space-y-4 border-t pt-6" aria-labelledby="addr-sec-address">
		<h3 id="addr-sec-address" class="text-base font-semibold">{m.sectionAddress}</h3>
		<div class="grid gap-4 sm:grid-cols-2 [&>*]:min-w-0">
			<div class="sm:col-span-2">
				<RegionPicker
					id="addr-region"
					bind:value={regionCode}
					error={err('region_code')}
					onselect={regionChosen}
				/>
			</div>
			<div class="sm:col-span-2">
				<FormField
					id="addr-line"
					name="address_line"
					label={m.addressLine}
					hint={m.addressLineHint}
					value={values?.address_line}
					autocomplete="street-address"
					maxlength={200}
					required
					error={err('address_line')}
				/>
			</div>
			<FormField
				id="addr-postal"
				name="postal_code"
				label={m.postalCode}
				hint={m.postalCodeHint}
				bind:value={postalCode}
				autocomplete="postal-code"
				inputmode="numeric"
				pattern="[0-9]{'{'}5{'}'}"
				maxlength={5}
				error={err('postal_code')}
			/>
			<FormField
				id="addr-note"
				name="note"
				label={m.note}
				value={values?.note}
				maxlength={200}
				optional
				error={err('note')}
			/>
			<div class="sm:col-span-2">
				<MapPicker
					id="addr-pin"
					bind:latitude
					bind:longitude
					{center}
					error={err('latitude') ?? err('longitude')}
				/>
			</div>
		</div>
	</section>

	<section class="mt-6 space-y-4 border-t pt-6" aria-labelledby="addr-sec-label">
		<h3 id="addr-sec-label" class="text-base font-semibold">{m.sectionLabel}</h3>
		<div class="flex flex-wrap gap-2" role="group" aria-label={m.label}>
			{#each m.labelPresets as preset (preset)}
				<button
					type="button"
					class={cn(
						'inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm transition-colors',
						label === preset
							? 'border-primary bg-secondary font-semibold text-secondary-foreground'
							: 'hover:border-foreground/30 hover:bg-muted'
					)}
					aria-pressed={label === preset}
					onclick={() => (label = preset)}
				>
					{#if labelKind(preset) === 'home'}<House class="size-4" aria-hidden="true" />
					{:else if labelKind(preset) === 'office'}<Building2 class="size-4" aria-hidden="true" />
					{:else if labelKind(preset) === 'apartment'}<Building class="size-4" aria-hidden="true" />
					{:else}<BedDouble class="size-4" aria-hidden="true" />{/if}
					{preset}
				</button>
			{/each}
		</div>
		<FormField
			id="addr-label"
			name="label"
			label={m.label}
			bind:value={label}
			maxlength={30}
			required
			error={err('label')}
		/>
		{#if offerDefault}
			<label
				class="flex min-h-14 cursor-pointer items-center gap-3 rounded-lg border px-4 py-3 text-sm transition-colors hover:bg-muted/60 has-checked:border-primary has-checked:bg-secondary/60"
			>
				<input
					type="checkbox"
					name="is_default"
					checked={defaultChecked}
					class="size-5 shrink-0 accent-primary"
				/>
				<span class="font-medium">{m.isDefault}</span>
			</label>
		{/if}
	</section>

	<!-- Stays in reach while the long form scrolls, on phones especially. -->
	<div
		class="sticky bottom-0 z-10 -mx-4 mt-6 flex gap-2 border-t bg-popover/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur sm:-mx-6 sm:justify-end sm:px-6 sm:py-4"
	>
		<Button type="button" variant="ghost" class="max-sm:flex-1" onclick={oncancel}>
			{m.cancelEdit}
		</Button>
		<Button type="submit" class="max-sm:flex-1 sm:min-w-40" disabled={busy}>
			{#if busy}<LoaderCircle class="animate-spin" aria-hidden="true" />{/if}
			{busy ? t().account.saving : m.save}
		</Button>
	</div>
</form>
