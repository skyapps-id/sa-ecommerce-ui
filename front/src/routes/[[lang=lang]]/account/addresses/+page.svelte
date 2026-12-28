<script lang="ts">
	import { enhance } from '$app/forms';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import MapPin from '@lucide/svelte/icons/map-pin';
	import MapPinned from '@lucide/svelte/icons/map-pinned';
	import Plus from '@lucide/svelte/icons/plus';
	import TriangleAlert from '@lucide/svelte/icons/triangle-alert';
	import Seo from '#lib/components/Seo.svelte';
	import AddressForm from '#lib/components/address/AddressForm.svelte';
	import FormAlert from '#lib/components/form/FormAlert.svelte';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import { href, t } from '#lib/i18n/page.js';
	import { fieldText } from '#lib/forms.js';
	import { addressLines, isPinned, needsRegion, valuesOf } from '#lib/address.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const m = $derived(t().addresses);
	const e = $derived(t().auth.errors);
	const done = $derived(page.url.searchParams.get('done'));
	const saveFailed = $derived(form?.action === 'save' ? form : null);
	const editing = $derived(data.editing);
	// After a failed save, show what was typed; else the address being edited.
	const values = $derived(
		saveFailed && 'values' in saveFailed
			? saveFailed.values
			: editing
				? valuesOf(editing)
				: undefined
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

	const listPath = $derived(href('/account/addresses'));
	const dialogOpen = $derived(data.creating || !!editing || !!saveFailed);

	function closeDialog() {
		goto(listPath, { reset: false });
	}
</script>

<Seo title={m.title} noindex />

<div class="space-y-6">
	<div class="flex flex-wrap items-start justify-between gap-4">
		<div>
			<h1 class="text-xl font-semibold">{m.title}</h1>
			<p class="mt-1 text-sm text-muted-foreground">{m.intro}</p>
		</div>
		{#if data.addresses.length > 0}
			<Button href="?new" data-sveltekit-noscroll class="max-sm:w-full">
				<Plus aria-hidden="true" />{m.add}
			</Button>
		{/if}
	</div>

	<FormAlert
		code={listCode}
		success={done === 'saved' ? m.saved : done === 'deleted' ? m.deleted : undefined}
	/>

	{#if data.addresses.length === 0}
		<div
			class="flex flex-col items-center gap-3 rounded-xl border border-dashed px-6 py-12 text-center"
		>
			<MapPinned class="size-10 text-muted-foreground" aria-hidden="true" />
			<p class="font-medium">{m.empty}</p>
			<p class="text-sm text-muted-foreground">{m.emptyHelp}</p>
			<Button href="?new" data-sveltekit-noscroll class="mt-2">
				<Plus aria-hidden="true" />{m.add}
			</Button>
		</div>
	{:else}
		<ul class="space-y-4">
			{#each data.addresses as a (a.id)}
				<li>
					<Card.Root class={a.is_default ? 'ring-1 ring-primary/40' : ''}>
						<Card.Header>
							<Card.Title class="flex flex-wrap items-center gap-2">
								<h2 class="text-base font-semibold">{a.label}</h2>
								{#if a.is_default}<Badge>{m.default}</Badge>{/if}
								{#if needsRegion(a)}
									<Badge variant="outline" class="border-promo text-promo">
										<TriangleAlert aria-hidden="true" />{m.needsRegion}
									</Badge>
								{:else if isPinned(a)}
									<Badge variant="secondary">
										<MapPin aria-hidden="true" />{m.pinSet}
									</Badge>
								{/if}
							</Card.Title>
						</Card.Header>
						<Card.Content class="space-y-1 text-sm">
							<p class="font-medium">{a.recipient_name}</p>
							<p class="text-muted-foreground">{a.phone}</p>
							{#each addressLines(a) as line, i (i)}<p>{line}</p>{/each}
							{#if a.note}<p class="text-muted-foreground italic">{a.note}</p>{/if}
							{#if needsRegion(a)}<p class="text-promo">{m.needsRegionHelp}</p>{/if}
						</Card.Content>
						<Card.Footer class="flex flex-wrap gap-2">
							<Button href="?edit={a.id}" data-sveltekit-noscroll variant="outline">
								{m.edit}
								<span class="sr-only">{a.label}</span>
							</Button>
							{#if !a.is_default && !needsRegion(a)}
								<form method="post" action="?/makeDefault" {@attach enhance()}>
									<input type="hidden" name="id" value={a.id} />
									<Button type="submit" variant="ghost">{m.makeDefault}</Button>
								</form>
							{/if}
							<form
								method="post"
								action="?/delete"
								class="ml-auto"
								{@attach enhance(({ cancel }) => {
									if (!confirm(m.confirmDelete(a.label))) cancel();
								})}
							>
								<input type="hidden" name="id" value={a.id} />
								<Button type="submit" variant="ghost" class="text-destructive">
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
</div>

<Dialog.Root
	bind:open={
		() => dialogOpen,
		(open) => {
			if (!open) closeDialog();
		}
	}
>
	<Dialog.Content
		class="max-h-[92dvh] overflow-y-auto max-sm:top-0 max-sm:left-0 max-sm:h-dvh max-sm:max-h-dvh max-sm:w-full max-sm:max-w-none max-sm:translate-x-0 max-sm:translate-y-0 max-sm:content-start max-sm:rounded-none max-sm:p-4 sm:max-w-2xl"
		closeLabel={m.close}
		onOpenAutoFocus={(ev) => ev.preventDefault()}
	>
		<Dialog.Header>
			<Dialog.Title class="text-lg font-semibold">
				{formId ? m.editTitle : m.addTitle}
			</Dialog.Title>
		</Dialog.Header>
		<!-- Rebuilt for each address so nothing typed or ticked carries over. -->
		{#key page.url.search}
			<AddressForm
				addressId={formId}
				{values}
				{err}
				code={saveCode}
				offerDefault={!isEditingDefault && data.addresses.length > 0}
				defaultChecked={saveFailed && 'isDefault' in saveFailed ? !!saveFailed.isDefault : false}
				oncancel={closeDialog}
			/>
		{/key}
	</Dialog.Content>
</Dialog.Root>
