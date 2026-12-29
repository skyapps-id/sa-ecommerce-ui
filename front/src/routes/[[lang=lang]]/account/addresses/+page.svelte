<script lang="ts">
	import { enhance } from '$app/forms';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import type { Address } from '@sa-ecommerce/api';
	import Building from '@lucide/svelte/icons/building';
	import Building2 from '@lucide/svelte/icons/building-2';
	import BedDouble from '@lucide/svelte/icons/bed-double';
	import House from '@lucide/svelte/icons/house';
	import LoaderCircle from '@lucide/svelte/icons/loader-circle';
	import MapPin from '@lucide/svelte/icons/map-pin';
	import MapPinned from '@lucide/svelte/icons/map-pinned';
	import NotebookPen from '@lucide/svelte/icons/notebook-pen';
	import Pencil from '@lucide/svelte/icons/pencil';
	import Plus from '@lucide/svelte/icons/plus';
	import Star from '@lucide/svelte/icons/star';
	import Trash2 from '@lucide/svelte/icons/trash-2';
	import TriangleAlert from '@lucide/svelte/icons/triangle-alert';
	import XIcon from '@lucide/svelte/icons/x';
	import Seo from '#lib/components/Seo.svelte';
	import AddressForm from '#lib/components/address/AddressForm.svelte';
	import FormAlert from '#lib/components/form/FormAlert.svelte';
	import * as AlertDialog from '#lib/components/ui/alert-dialog/index.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import { href, t } from '#lib/i18n/page.js';
	import { fieldText } from '#lib/forms.js';
	import { cn } from '#lib/utils.js';
	import {
		MAX_ADDRESSES,
		addressLines,
		isPinned,
		labelKind,
		needsPin,
		needsRegion,
		valuesOf,
		type LabelKind
	} from '#lib/address.js';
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
	const full = $derived(data.addresses.length >= MAX_ADDRESSES);

	const listPath = $derived(href('/account/addresses'));
	const dialogOpen = $derived(data.creating || !!editing || !!saveFailed);

	function closeDialog() {
		goto(listPath, { reset: false });
	}

	// Asked before deleting; without JavaScript the card's own form deletes at once.
	let toDelete = $state<Address | null>(null);
	let deleting = $state(false);
</script>

<Seo title={m.title} noindex />

<div class="space-y-6">
	<div class="flex flex-wrap items-end justify-between gap-4">
		<div>
			<h1 class="text-xl font-semibold">{m.title}</h1>
			<p class="mt-1 text-sm text-muted-foreground">
				{m.intro}
				{#if data.addresses.length > 0}
					<span aria-hidden="true">·</span>
					<span class="tabular-nums">{m.count(data.addresses.length, MAX_ADDRESSES)}</span>
				{/if}
			</p>
		</div>
		{#if data.addresses.length > 0}
			{#if full}
				<Button disabled class="max-sm:w-full"><Plus aria-hidden="true" />{m.add}</Button>
			{:else}
				<Button href="?new" data-sveltekit-reset={false} class="max-sm:w-full">
					<Plus aria-hidden="true" />{m.add}
				</Button>
			{/if}
		{/if}
	</div>

	<FormAlert
		code={listCode ?? (full ? 'ADDRESS_LIMIT_REACHED' : undefined)}
		success={done === 'saved' ? m.saved : done === 'deleted' ? m.deleted : undefined}
	/>

	{#if data.addresses.length === 0}
		<div
			class="flex flex-col items-center gap-3 rounded-2xl border border-dashed bg-muted/40 px-6 py-14 text-center"
		>
			<span class="grid size-16 place-items-center rounded-full bg-secondary text-primary">
				<MapPinned class="size-8" aria-hidden="true" />
			</span>
			<p class="mt-1 font-heading text-lg font-medium">{m.empty}</p>
			<p class="max-w-xs text-sm text-muted-foreground">{m.emptyHelp}</p>
			<Button href="?new" data-sveltekit-reset={false} class="mt-2">
				<Plus aria-hidden="true" />{m.add}
			</Button>
		</div>
	{:else}
		<ul class="space-y-3">
			{#each data.addresses as a (a.id)}
				{@render card(a)}
			{/each}
		</ul>
	{/if}
</div>

{#snippet labelIcon(kind: LabelKind)}
	{#if kind === 'home'}<House class="size-5" />
	{:else if kind === 'office'}<Building2 class="size-5" />
	{:else if kind === 'apartment'}<Building class="size-5" />
	{:else if kind === 'boarding'}<BedDouble class="size-5" />
	{:else}<MapPin class="size-5" />{/if}
{/snippet}

{#snippet card(a: Address)}
	<li>
		<article
			class={cn(
				'rounded-xl border bg-card p-4 transition-colors sm:p-5',
				a.is_default ? 'border-primary/50 bg-secondary/40' : 'hover:border-foreground/20'
			)}
			aria-labelledby="addr-{a.id}"
		>
			<div class="flex gap-3 sm:gap-4">
				<span
					class={cn(
						'grid size-10 shrink-0 place-items-center rounded-full',
						a.is_default ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
					)}
					aria-hidden="true"
				>
					{@render labelIcon(labelKind(a.label))}
				</span>
				<div class="min-w-0 flex-1">
					<div class="flex flex-wrap items-center gap-x-2 gap-y-1">
						<h2 id="addr-{a.id}" class="font-heading text-base font-semibold">{a.label}</h2>
						{#if a.is_default}<Badge>{m.default}</Badge>{/if}
						{#if needsRegion(a)}
							<Badge variant="outline" class="border-promo text-promo">
								<TriangleAlert aria-hidden="true" />{m.needsRegion}
							</Badge>
						{:else if needsPin(a)}
							<Badge variant="outline" class="border-promo text-promo">
								<TriangleAlert aria-hidden="true" />{m.needsPin}
							</Badge>
						{:else if isPinned(a)}
							<Badge variant="secondary"><MapPin aria-hidden="true" />{m.pinSet}</Badge>
						{/if}
					</div>
					<p class="mt-1.5 text-sm wrap-break-word">
						<span class="font-semibold">{a.recipient_name}</span>
						<span class="text-muted-foreground"><span aria-hidden="true">·</span> {a.phone}</span>
					</p>
					<address class="mt-1 text-sm leading-snug wrap-break-word not-italic">
						{#each addressLines(a) as line, i (i)}
							<span class={cn('block', i > 0 && 'text-muted-foreground')}>{line}</span>
						{/each}
					</address>
					{#if a.note}
						<p class="mt-2 flex items-start gap-1.5 text-sm text-muted-foreground">
							<NotebookPen class="mt-0.5 size-4 shrink-0" aria-hidden="true" />
							<span class="min-w-0 wrap-break-word">{a.note}</span>
						</p>
					{/if}
					{#if needsRegion(a)}
						<p class="mt-3 rounded-md bg-promo/10 px-3 py-2 text-sm text-promo">
							{m.needsRegionHelp}
						</p>
					{:else if needsPin(a)}
						<p class="mt-3 rounded-md bg-promo/10 px-3 py-2 text-sm text-promo">
							{m.needsPinHelp}
						</p>
					{/if}
				</div>
			</div>

			<div class="mt-4 flex flex-wrap items-center gap-2 border-t pt-3 sm:pl-14">
				<Button href="?edit={a.id}" data-sveltekit-reset={false} variant="outline">
					<Pencil aria-hidden="true" />{m.edit}
					<span class="sr-only">{a.label}</span>
				</Button>
				{#if !a.is_default && !needsRegion(a) && !needsPin(a)}
					<form method="post" action="?/makeDefault" {@attach enhance()}>
						<input type="hidden" name="id" value={a.id} />
						<Button type="submit" variant="ghost">
							<Star aria-hidden="true" />{m.makeDefault}
							<span class="sr-only">{a.label}</span>
						</Button>
					</form>
				{/if}
				<form method="post" action="?/delete" class="ml-auto">
					<input type="hidden" name="id" value={a.id} />
					<Button
						type="submit"
						variant="ghost"
						class="text-destructive hover:bg-destructive/10 hover:text-destructive"
						onclick={(ev: MouseEvent) => {
							ev.preventDefault();
							toDelete = a;
						}}
					>
						<Trash2 aria-hidden="true" /><span class="max-sm:sr-only">{m.delete}</span>
						<span class="sr-only">{a.label}</span>
					</Button>
				</form>
			</div>
		</article>
	</li>
{/snippet}

<AlertDialog.Root
	bind:open={
		() => !!toDelete,
		(open) => {
			if (!open && !deleting) toDelete = null;
		}
	}
>
	<AlertDialog.Content>
		<AlertDialog.Header>
			<AlertDialog.Title>{m.deleteTitle}</AlertDialog.Title>
			<AlertDialog.Description>{m.deleteText(toDelete?.label ?? '')}</AlertDialog.Description>
		</AlertDialog.Header>
		<form
			method="post"
			action="?/delete"
			{@attach enhance(() => {
				deleting = true;
				return async ({ update }) => {
					await update();
					deleting = false;
					toDelete = null;
				};
			})}
		>
			<input type="hidden" name="id" value={toDelete?.id ?? ''} />
			<AlertDialog.Footer>
				<AlertDialog.Cancel disabled={deleting}>{m.keep}</AlertDialog.Cancel>
				<Button
					type="submit"
					class="bg-destructive text-destructive-foreground hover:bg-destructive/90"
					disabled={deleting}
				>
					{#if deleting}
						<LoaderCircle class="animate-spin" aria-hidden="true" />{m.deleting}
					{:else}
						<Trash2 aria-hidden="true" />{m.delete}
					{/if}
				</Button>
			</AlertDialog.Footer>
		</form>
	</AlertDialog.Content>
</AlertDialog.Root>

<Dialog.Root
	bind:open={
		() => dialogOpen,
		(open) => {
			if (!open) closeDialog();
		}
	}
>
	<Dialog.Content
		class="max-h-[92dvh] gap-0 overflow-x-hidden overflow-y-auto p-0 max-sm:top-0 max-sm:left-0 max-sm:h-dvh max-sm:max-h-dvh max-sm:w-full max-sm:max-w-none max-sm:translate-x-0 max-sm:translate-y-0 max-sm:content-start max-sm:rounded-none sm:max-w-2xl"
		showCloseButton={false}
		onOpenAutoFocus={(ev) => ev.preventDefault()}
	>
		<!-- Title and close stay in reach while the long form scrolls. -->
		<Dialog.Header
			class="sticky top-0 z-10 flex-row items-center justify-between gap-2 border-b bg-popover px-4 py-2 sm:px-6 sm:py-3"
		>
			<Dialog.Title class="text-lg font-semibold">
				{formId ? m.editTitle : m.addTitle}
			</Dialog.Title>
			<Dialog.Close>
				{#snippet child({ props })}
					<Button variant="ghost" size="icon" class="-mr-2" {...props}>
						<XIcon /><span class="sr-only">{m.close}</span>
					</Button>
				{/snippet}
			</Dialog.Close>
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
