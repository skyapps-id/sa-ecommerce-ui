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
	class="grid gap-4 sm:grid-cols-2 [&>*]:min-w-0"
	{@attach enhance(() => {
		busy = true;
		return async ({ update }) => {
			await update({ reset: false });
			busy = false;
		};
	})}
>
	<div class="sm:col-span-2"><FormAlert {code} /></div>
	<input type="hidden" name="id" value={addressId} />

	<div class="space-y-2 sm:col-span-2">
		<FormField
			id="addr-label"
			name="label"
			label={m.label}
			bind:value={label}
			maxlength={30}
			required
			error={err('label')}
		/>
		<div class="flex flex-wrap gap-2">
			{#each m.labelPresets as preset (preset)}
				<button
					type="button"
					class={cn(
						'min-h-9 rounded-full border px-3 text-sm transition-colors',
						label === preset
							? 'border-primary bg-primary/10 font-medium text-primary'
							: 'hover:bg-muted'
					)}
					aria-pressed={label === preset}
					onclick={() => (label = preset)}
				>
					{preset}
				</button>
			{/each}
		</div>
	</div>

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

	{#if offerDefault}
		<label class="flex min-h-11 items-center gap-3 text-sm sm:col-span-2">
			<input
				type="checkbox"
				name="is_default"
				checked={defaultChecked}
				class="size-5 accent-primary"
			/>
			{m.isDefault}
		</label>
	{/if}

	<!-- Stays in reach while the long form scrolls, on phones especially. -->
	<div
		class="sticky -bottom-4 -mx-4 -mb-4 flex gap-2 border-t bg-popover px-4 py-3 sm:-bottom-6 sm:col-span-2 sm:-mx-6 sm:-mb-6 sm:justify-end sm:px-6 sm:py-4"
	>
		<Button type="button" variant="ghost" class="max-sm:flex-1" onclick={oncancel}>
			{m.cancelEdit}
		</Button>
		<Button type="submit" class="max-sm:flex-1" disabled={busy}>
			{busy ? t().account.saving : m.save}
		</Button>
	</div>
</form>
