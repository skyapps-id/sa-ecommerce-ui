<script lang="ts">
	import { createQuery, useQueryClient } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import BookOpenIcon from '@lucide/svelte/icons/book-image';
	import LinkIcon from '@lucide/svelte/icons/link';
	import type { StorefrontSettings } from '@sa-ecommerce/api';
	import { beforeNavigate } from '$app/navigation';
	import SaveBar from '#lib/components/settings/SaveBar.svelte';
	import SettingsCard from '#lib/components/settings/SettingsCard.svelte';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Label } from '@sa-ecommerce/ui/components/ui/label/index.js';
	import { Skeleton } from '@sa-ecommerce/ui/components/ui/skeleton/index.js';
	import { Switch } from '@sa-ecommerce/ui/components/ui/switch/index.js';
	import { api, errorMessage } from '@sa-ecommerce/ui/api.js';
	import { t } from '#lib/i18n/locale.svelte.js';

	const queryClient = useQueryClient();
	const m = $derived(t());
	const ms = $derived(m.storefront);

	const KEY = ['settings', 'storefront'];
	const settingsQ = createQuery(() => ({
		queryKey: KEY,
		queryFn: () => api.admin.settings.storefront()
	}));

	// The form starts from the saved settings, and again after each save.
	let form = $state<StorefrontSettings | null>(null);
	let loadedFrom: StorefrontSettings | undefined;
	$effect(() => {
		if (settingsQ.data && settingsQ.data !== loadedFrom) {
			loadedFrom = settingsQ.data;
			form = { ...settingsQ.data };
		}
	});

	let busy = $state(false);
	const dirty = $derived(
		!!form &&
			!!settingsQ.data &&
			(form.catalog_mode !== settingsQ.data.catalog_mode ||
				form.show_shop_links !== settingsQ.data.show_shop_links)
	);

	// Ask before dropping edits.
	beforeNavigate(({ cancel, type }) => {
		if (dirty && !busy && (type === 'leave' || !confirm(m.settings.leave))) cancel();
	});

	function discard() {
		if (settingsQ.data) form = { ...settingsQ.data };
	}

	async function save(e: SubmitEvent) {
		e.preventDefault();
		if (!form || !dirty) return;
		busy = true;
		try {
			queryClient.setQueryData(KEY, await api.admin.settings.saveStorefront(form));
			toast.success(ms.saved);
		} catch (e) {
			toast.error(errorMessage(e));
		} finally {
			busy = false;
		}
	}
</script>

{#if settingsQ.isError}
	<div class="rounded-xl border border-destructive/30 bg-destructive/5 p-6 text-sm">
		<p class="text-destructive">{errorMessage(settingsQ.error)}</p>
		<Button variant="outline" class="mt-3" onclick={() => settingsQ.refetch()}>
			{m.common.retry}
		</Button>
	</div>
{:else if !form}
	<div class="space-y-6">
		{#each { length: 2 }, i (i)}<Skeleton class="h-40 w-full rounded-xl" />{/each}
	</div>
{:else}
	<form class="space-y-6" onsubmit={save} novalidate>
		<SettingsCard
			id="sec-catalog"
			icon={BookOpenIcon}
			title={ms.catalogTitle}
			help={ms.catalogHelp}
		>
			<div class="flex items-start justify-between gap-4">
				<div class="min-w-0">
					<Label for="catalog-mode">{ms.catalog}</Label>
					<p id="catalog-mode-note" class="mt-1 text-sm text-muted-foreground">{ms.catalogNote}</p>
				</div>
				<Switch
					id="catalog-mode"
					bind:checked={form.catalog_mode}
					aria-describedby="catalog-mode-note"
				/>
			</div>
			{#if form.catalog_mode}
				<p class="mt-4 rounded-lg bg-muted px-3 py-2 text-sm text-muted-foreground">
					{ms.flashNote}
				</p>
			{/if}
		</SettingsCard>

		<SettingsCard id="sec-links" icon={LinkIcon} title={ms.linksTitle} help={ms.linksHelp}>
			<div class="flex items-start justify-between gap-4">
				<div class="min-w-0">
					<Label for="shop-links">{ms.links}</Label>
					<p id="shop-links-note" class="mt-1 text-sm text-muted-foreground">{ms.linksNote}</p>
				</div>
				<Switch
					id="shop-links"
					bind:checked={form.show_shop_links}
					aria-describedby="shop-links-note"
				/>
			</div>
			{#if form.catalog_mode && !form.show_shop_links}
				<p class="mt-4 rounded-lg bg-muted px-3 py-2 text-sm text-muted-foreground">
					{ms.noButton}
				</p>
			{:else if !form.show_shop_links}
				<p class="mt-4 rounded-lg bg-muted px-3 py-2 text-sm text-muted-foreground">
					{ms.noButtonShops}
				</p>
			{/if}
		</SettingsCard>

		<SaveBar {dirty} saving={busy} ondiscard={discard} />
	</form>
{/if}
