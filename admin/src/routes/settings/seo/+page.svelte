<script lang="ts">
	import { createQuery, useQueryClient } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import GlobeIcon from '@lucide/svelte/icons/globe';
	import SearchIcon from '@lucide/svelte/icons/search';
	import Share2Icon from '@lucide/svelte/icons/share-2';
	import type { StoreSeo } from '@sa-ecommerce/api';
	import { beforeNavigate } from '$app/navigation';
	import { PUBLIC_FRONT_URL } from '$app/env/public';
	import BannerImageField from '#lib/components/banners/BannerImageField.svelte';
	import SaveBar from '#lib/components/settings/SaveBar.svelte';
	import SettingField from '#lib/components/settings/SettingField.svelte';
	import SettingsCard from '#lib/components/settings/SettingsCard.svelte';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Label } from '@sa-ecommerce/ui/components/ui/label/index.js';
	import { Skeleton } from '@sa-ecommerce/ui/components/ui/skeleton/index.js';
	import { Switch } from '@sa-ecommerce/ui/components/ui/switch/index.js';
	import { api, errorMessage, fieldErrors } from '@sa-ecommerce/ui/api.js';
	import { searchPreview, seoForm, storeError, type SeoForm } from '#lib/store.js';
	import { t } from '#lib/i18n/locale.svelte.js';

	const queryClient = useQueryClient();
	const m = $derived(t());
	const ms = $derived(m.storeSettings);

	const KEY = ['settings', 'seo'];
	const seoQ = createQuery(() => ({ queryKey: KEY, queryFn: () => api.admin.settings.seo() }));
	// For the preview: empty SEO texts fall back to the store's own.
	const storeQ = createQuery(() => ({
		queryKey: ['settings', 'store'],
		queryFn: () => api.admin.settings.store()
	}));

	// The form starts from the saved settings, and again after each save.
	let form = $state<SeoForm | null>(null);
	let loadedFrom: StoreSeo | undefined;
	$effect(() => {
		if (seoQ.data && seoQ.data !== loadedFrom) {
			loadedFrom = seoQ.data;
			form = seoForm(seoQ.data);
		}
	});

	let errors = $state<Record<string, string>>({});
	let busy = $state(false);
	const err = (key: string) => (errors[key] ? storeError(key, errors[key], ms.errors) : undefined);

	const profile = $derived(storeQ.data ?? { name: '', tagline: '', description: '' });
	const preview = $derived(form ? searchPreview(form, profile) : null);
	const host = PUBLIC_FRONT_URL.replace(/^https?:\/\//, '');

	const dirty = $derived(
		!!form && !!seoQ.data && JSON.stringify(form) !== JSON.stringify(seoForm(seoQ.data))
	);

	// Switching tabs is one click, so ask before dropping edits.
	beforeNavigate(({ cancel, type }) => {
		if (dirty && !busy && (type === 'leave' || !confirm(m.settings.leave))) cancel();
	});

	function discard() {
		if (seoQ.data) form = seoForm(seoQ.data);
		errors = {};
	}

	async function save(e: SubmitEvent) {
		e.preventDefault();
		if (!form || !dirty) return;
		busy = true;
		errors = {};
		try {
			queryClient.setQueryData(KEY, await api.admin.settings.saveSeo(form));
			toast.success(ms.saved);
		} catch (e) {
			errors = fieldErrors(e);
			if (Object.keys(errors).length) {
				toast.error(ms.failed);
				requestAnimationFrame(() =>
					document.querySelector<HTMLElement>('main [aria-invalid="true"]')?.focus()
				);
			} else toast.error(errorMessage(e));
		} finally {
			busy = false;
		}
	}
</script>

{#if seoQ.isError}
	<div class="rounded-xl border border-destructive/30 bg-destructive/5 p-6 text-sm">
		<p class="text-destructive">{errorMessage(seoQ.error)}</p>
		<Button variant="outline" class="mt-3" onclick={() => seoQ.refetch()}>{m.common.retry}</Button>
	</div>
{:else if !form}
	<div class="space-y-6">
		{#each { length: 2 }, i (i)}<Skeleton class="h-64 w-full rounded-xl" />{/each}
	</div>
{:else}
	<form class="space-y-6" onsubmit={save} novalidate>
		<SettingsCard id="sec-search" icon={SearchIcon} title={ms.searchTitle} help={ms.searchHelp}>
			<div class="grid gap-x-4 gap-y-4 sm:grid-cols-2">
				<SettingField
					id="seo-title"
					label={ms.seoTitle}
					bind:value={form.title}
					maxlength={100}
					advised={60}
					placeholder={searchPreview({ title: '', description: '' }, profile).title}
					error={err('title')}
				/>
				<SettingField
					id="seo-title-en"
					label={ms.inEnglish(ms.seoTitle)}
					bind:value={form.translations.en.title}
					maxlength={100}
					advised={60}
					lang="en"
					placeholder={ms.englishEmpty}
					error={err('translations.en.title')}
				/>
				<SettingField
					id="seo-desc"
					label={ms.seoDescription}
					bind:value={form.description}
					maxlength={300}
					advised={160}
					rows={4}
					placeholder={profile.description}
					error={err('description')}
				/>
				<SettingField
					id="seo-desc-en"
					label={ms.inEnglish(ms.seoDescription)}
					bind:value={form.translations.en.description}
					maxlength={300}
					advised={160}
					rows={4}
					lang="en"
					placeholder={ms.englishEmpty}
					error={err('translations.en.description')}
				/>
				{#if preview}
					<div class="space-y-1.5 sm:col-span-2">
						<p class="text-sm font-medium">{ms.preview}</p>
						<div class="rounded-lg border bg-muted/30 p-4">
							<p class="text-xs text-muted-foreground">{host}</p>
							<p class="mt-1 text-lg leading-snug wrap-break-word text-primary">{preview.title}</p>
							<p class="mt-1 text-sm wrap-break-word text-muted-foreground">
								{preview.description}
							</p>
						</div>
						<p class="text-xs text-muted-foreground">{ms.previewNote}</p>
					</div>
				{/if}
			</div>
		</SettingsCard>

		<div class="grid gap-6 lg:grid-cols-2">
			<SettingsCard id="sec-share" icon={Share2Icon} title={ms.shareTitle} help={ms.shareHelp}>
				<BannerImageField
					id="seo-image"
					bind:value={form.image_url}
					label={ms.shareImage}
					help={ms.shareImageHelp}
					aspect="h-44"
					fit="contain"
					error={err('image_url')}
				/>
			</SettingsCard>
			<SettingsCard id="sec-index" icon={GlobeIcon} title={ms.indexTitle} help={ms.indexHelp}>
				<div class="space-y-5">
					<div class="flex items-start justify-between gap-4">
						<div class="space-y-1">
							<Label for="seo-visible">{ms.visible}</Label>
							<p id="seo-visible-hint" class="text-xs text-muted-foreground">{ms.visibleHelp}</p>
						</div>
						<Switch
							id="seo-visible"
							bind:checked={() => !form?.hidden, (v) => form && (form.hidden = !v)}
							aria-describedby="seo-visible-hint"
						/>
					</div>
					<SettingField
						id="seo-google"
						label={ms.verification}
						bind:value={form.google_verification}
						maxlength={300}
						help={ms.verificationHelp}
						error={err('google_verification')}
					/>
				</div>
			</SettingsCard>
		</div>

		<SaveBar {dirty} saving={busy} ondiscard={discard} />
	</form>
{/if}
