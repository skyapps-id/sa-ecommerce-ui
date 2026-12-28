<script lang="ts">
	import { enhance } from '$app/forms';
	import { page } from '$app/state';
	import Seo from '#lib/components/Seo.svelte';
	import FormAlert from '#lib/components/form/FormAlert.svelte';
	import FormField from '#lib/components/form/FormField.svelte';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import { href, t } from '#lib/i18n/page.js';
	import { fieldText } from '#lib/forms.js';
	import { addressLines } from '#lib/address.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const m = $derived(t().addresses);
	const e = $derived(t().auth.errors);
	const done = $derived(page.url.searchParams.get('done'));
	const saveFailed = $derived(form?.action === 'save' ? form : null);
	// After a failed save, show what was typed; else the address being edited.
	const editing = $derived(data.editing);
	const values = $derived(
		saveFailed && 'values' in saveFailed ? saveFailed.values : (editing ?? undefined)
	);
	const formId = $derived(saveFailed && 'id' in saveFailed ? saveFailed.id : (editing?.id ?? ''));
	const isEditingDefault = $derived(
		!!formId && data.addresses.some((a) => a.id === formId && a.is_default)
	);
	const err = (field: string) => {
		const reason = saveFailed && 'errors' in saveFailed ? saveFailed.errors?.[field] : undefined;
		return reason ? fieldText(field, reason, e) : undefined;
	};
	const listCode = $derived(
		form && form.action !== 'save' && 'code' in form ? form.code : undefined
	);
	const saveCode = $derived(saveFailed && 'code' in saveFailed ? saveFailed.code : undefined);

	let busy = $state(false);
</script>

<Seo title={m.title} noindex />

<div class="space-y-6">
	<div>
		<h1 class="text-xl font-semibold">{m.title}</h1>
		<p class="mt-1 text-sm text-muted-foreground">{m.intro}</p>
	</div>

	<FormAlert
		code={listCode}
		success={done === 'saved' ? m.saved : done === 'deleted' ? m.deleted : undefined}
	/>

	{#if data.addresses.length === 0}
		<p class="text-muted-foreground">{m.empty}</p>
	{:else}
		<ul class="grid gap-4 sm:grid-cols-2">
			{#each data.addresses as a (a.id)}
				<li>
					<Card.Root class="h-full">
						<Card.Header>
							<Card.Title class="flex items-center gap-2">
								<h2 class="text-base font-semibold">{a.label}</h2>
								{#if a.is_default}<Badge>{m.default}</Badge>{/if}
							</Card.Title>
						</Card.Header>
						<Card.Content class="space-y-1 text-sm">
							<p class="font-medium">{a.recipient_name} · {a.phone}</p>
							{#each addressLines(a) as line, i (i)}<p>{line}</p>{/each}
							{#if a.note}<p class="text-muted-foreground">{a.note}</p>{/if}
						</Card.Content>
						<Card.Footer class="flex flex-wrap gap-2">
							<Button href="?edit={a.id}" variant="outline" class="h-11">{m.edit}</Button>
							{#if !a.is_default}
								<form method="post" action="?/makeDefault" {@attach enhance()}>
									<input type="hidden" name="id" value={a.id} />
									<Button type="submit" variant="ghost" class="h-11">{m.makeDefault}</Button>
								</form>
							{/if}
							<form
								method="post"
								action="?/delete"
								{@attach enhance(({ cancel }) => {
									if (!confirm(m.confirmDelete(a.label))) cancel();
								})}
							>
								<input type="hidden" name="id" value={a.id} />
								<Button type="submit" variant="ghost" class="h-11 text-destructive">
									{m.delete}
									<span class="sr-only">{a.label}</span>
								</Button>
							</form>
						</Card.Footer>
					</Card.Root>
				</li>
			{/each}
		</ul>
	{/if}

	<Card.Root id="address-form">
		<Card.Header>
			<Card.Title>
				<h2 class="text-lg font-semibold">{formId ? m.editTitle : m.addTitle}</h2>
			</Card.Title>
		</Card.Header>
		<Card.Content>
			<!-- Rebuilt on every navigation so nothing typed or ticked carries over
			     from the previous address. -->
			{#key page.url.search}
				<form
					method="post"
					action="?/save"
					class="grid gap-4 sm:grid-cols-2"
					{@attach enhance(() => {
						busy = true;
						return async ({ update }) => {
							await update({ reset: false });
							busy = false;
						};
					})}
				>
					<div class="sm:col-span-2"><FormAlert code={saveCode} /></div>
					<input type="hidden" name="id" value={formId} />
					<FormField
						id="addr-label"
						name="label"
						label={m.label}
						hint={m.labelHint}
						value={values?.label}
						maxlength={30}
						required
						error={err('label')}
					/>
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
					<FormField
						id="addr-postal"
						name="postal_code"
						label={m.postalCode}
						value={values?.postal_code}
						autocomplete="postal-code"
						inputmode="numeric"
						pattern="[0-9]{'{'}5{'}'}"
						maxlength={5}
						required
						error={err('postal_code')}
					/>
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
						id="addr-district"
						name="district"
						label={m.district}
						value={values?.district}
						autocomplete="address-level3"
						maxlength={100}
						required
						error={err('district')}
					/>
					<FormField
						id="addr-city"
						name="city"
						label={m.city}
						value={values?.city}
						autocomplete="address-level2"
						maxlength={100}
						required
						error={err('city')}
					/>
					<FormField
						id="addr-province"
						name="province"
						label={m.province}
						value={values?.province}
						autocomplete="address-level1"
						maxlength={100}
						required
						error={err('province')}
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
					{#if !isEditingDefault && data.addresses.length > 0}
						<label class="flex min-h-11 items-center gap-3 text-sm sm:col-span-2">
							<input
								type="checkbox"
								name="is_default"
								checked={saveFailed && 'isDefault' in saveFailed ? saveFailed.isDefault : false}
								class="size-5 accent-primary"
							/>
							{m.isDefault}
						</label>
					{/if}
					<div class="flex flex-wrap gap-2 sm:col-span-2">
						<Button type="submit" class="h-11" disabled={busy}>{m.save}</Button>
						{#if formId}
							<Button href={href('/account/addresses')} variant="ghost" class="h-11">
								{m.cancelEdit}
							</Button>
						{/if}
					</div>
				</form>
			{/key}
		</Card.Content>
	</Card.Root>
</div>
