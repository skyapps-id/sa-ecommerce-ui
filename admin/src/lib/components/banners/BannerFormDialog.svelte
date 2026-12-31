<script lang="ts">
	import { createMutation, useQueryClient } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import type { Banner, BannerInput } from '@sa-ecommerce/api';
	import * as Dialog from '@sa-ecommerce/ui/components/ui/dialog/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { Label } from '@sa-ecommerce/ui/components/ui/label/index.js';
	import { Switch } from '@sa-ecommerce/ui/components/ui/switch/index.js';
	import BannerImageField from './BannerImageField.svelte';
	import { api, ApiError, errorMessage } from '@sa-ecommerce/ui/api.js';
	import { fromLocalInput, toLocalInput } from '#lib/banners.js';
	import { t } from '#lib/i18n/locale.svelte.js';

	interface Props {
		open: boolean;
		/** null creates a new banner. */
		banner: Banner | null;
	}

	let { open = $bindable(), banner }: Props = $props();

	const queryClient = useQueryClient();
	const m = $derived(t());
	const mb = $derived(m.banners);

	let title = $state('');
	let imageUrl = $state('');
	let mobileImageUrl = $state('');
	let linkUrl = $state('');
	let startsAt = $state('');
	let endsAt = $state('');
	let isActive = $state(true);
	let titleEn = $state('');
	let imageEn = $state('');
	let mobileImageEn = $state('');
	let fieldErrors = $state<Record<string, string>>({});

	// Reset the form each time the dialog opens.
	$effect(() => {
		if (!open) return;
		title = banner?.title ?? '';
		imageUrl = banner?.image_url ?? '';
		mobileImageUrl = banner?.mobile_image_url ?? '';
		linkUrl = banner?.link_url ?? '';
		startsAt = toLocalInput(banner?.starts_at);
		endsAt = toLocalInput(banner?.ends_at);
		isActive = banner?.is_active ?? true;
		titleEn = banner?.translations.en?.title ?? '';
		imageEn = banner?.translations.en?.image_url ?? '';
		mobileImageEn = banner?.translations.en?.mobile_image_url ?? '';
		fieldErrors = {};
	});

	const fieldText = (field: string, reason: string) => {
		if (reason.startsWith("validation failed on 'required'")) return m.fields.fallback;
		const known: Record<string, string> = {
			title: mb.titleHelp,
			image_url: mb.imageRequired,
			link_url: mb.linkHelp,
			ends_at: mb.endsAfterStart
		};
		return known[field.split('.').pop() ?? ''] ?? m.fields.fallback;
	};

	const save = createMutation(() => ({
		mutationFn: (input: BannerInput) =>
			banner ? api.admin.banners.update(banner.id, input) : api.admin.banners.create(input),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ['banners'] });
			toast.success(banner ? mb.updated : mb.added);
			open = false;
		},
		onError: (e) => {
			if (e instanceof ApiError && e.details) {
				fieldErrors = Object.fromEntries(
					Object.entries(e.details).map(([k, v]) => [k, fieldText(k, v)])
				);
			}
			toast.error(errorMessage(e));
		}
	}));

	function submit(event: SubmitEvent) {
		event.preventDefault();
		const errors: Record<string, string> = {};
		if (!title.trim()) errors.title = m.fields.fallback;
		if (!imageUrl) errors.image_url = mb.imageRequired;
		const start = fromLocalInput(startsAt);
		const end = fromLocalInput(endsAt);
		if (start && end && start >= end) errors.ends_at = mb.endsAfterStart;
		fieldErrors = errors;
		if (Object.keys(errors).length > 0) return;

		save.mutate({
			title: title.trim(),
			image_url: imageUrl,
			mobile_image_url: mobileImageUrl || null,
			link_url: linkUrl.trim() || null,
			is_active: isActive,
			starts_at: start,
			ends_at: end,
			// Sent whole every time: emptied fields remove the translation.
			translations: {
				en: { title: titleEn.trim(), image_url: imageEn, mobile_image_url: mobileImageEn }
			}
		});
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-2xl">
		<form onsubmit={submit} class="space-y-5" novalidate>
			<Dialog.Header>
				<Dialog.Title>{banner ? mb.editTitle : mb.addTitle}</Dialog.Title>
				<Dialog.Description>{mb.formDescription}</Dialog.Description>
			</Dialog.Header>

			<BannerImageField
				id="banner-image"
				bind:value={imageUrl}
				label={mb.image}
				help={mb.imageHelp}
				aspect="aspect-3/1"
				error={fieldErrors.image_url}
			/>

			<div class="grid gap-5 sm:grid-cols-[1fr_14rem]">
				<div class="space-y-4">
					<div class="space-y-1.5">
						<Label for="banner-title">{mb.bannerTitle}</Label>
						<Input
							id="banner-title"
							bind:value={title}
							required
							maxlength={100}
							aria-invalid={!!fieldErrors.title}
							aria-describedby="banner-title-help{fieldErrors.title ? ' banner-title-error' : ''}"
						/>
						<p id="banner-title-help" class="text-xs text-muted-foreground">{mb.titleHelp}</p>
						{#if fieldErrors.title}
							<p id="banner-title-error" class="text-xs text-destructive">{fieldErrors.title}</p>
						{/if}
					</div>
					<div class="space-y-1.5">
						<Label for="banner-link">{mb.link}</Label>
						<Input
							id="banner-link"
							bind:value={linkUrl}
							maxlength={1000}
							inputmode="url"
							autocomplete="off"
							placeholder="/categories/…"
							class="font-mono"
							aria-invalid={!!fieldErrors.link_url}
							aria-describedby="banner-link-help"
						/>
						<p
							id="banner-link-help"
							class="text-xs {fieldErrors.link_url ? 'text-destructive' : 'text-muted-foreground'}"
						>
							{mb.linkHelp}
						</p>
					</div>
				</div>
				<BannerImageField
					id="banner-mobile"
					bind:value={mobileImageUrl}
					label={mb.mobileImage}
					help={mb.mobileImageHelp}
					aspect="aspect-2/1"
					error={fieldErrors.mobile_image_url}
				/>
			</div>

			<fieldset class="space-y-3 rounded-md border p-3">
				<legend class="px-1 text-sm font-medium">{mb.schedule}</legend>
				<p class="text-xs text-muted-foreground">{mb.scheduleHelp}</p>
				<div class="grid gap-3 sm:grid-cols-2">
					<div class="space-y-1.5">
						<Label for="banner-start">{mb.startsAt}</Label>
						<Input id="banner-start" type="datetime-local" bind:value={startsAt} />
					</div>
					<div class="space-y-1.5">
						<Label for="banner-end">{mb.endsAt}</Label>
						<Input
							id="banner-end"
							type="datetime-local"
							bind:value={endsAt}
							aria-invalid={!!fieldErrors.ends_at}
							aria-describedby={fieldErrors.ends_at ? 'banner-end-error' : undefined}
						/>
						{#if fieldErrors.ends_at}
							<p id="banner-end-error" class="text-xs text-destructive">{fieldErrors.ends_at}</p>
						{/if}
					</div>
				</div>
			</fieldset>

			<div class="flex items-center justify-between gap-4 rounded-md border p-3">
				<div>
					<Label for="banner-active">{m.common.active}</Label>
					<p class="text-xs text-muted-foreground">{mb.activeHelp}</p>
				</div>
				<Switch id="banner-active" bind:checked={isActive} />
			</div>

			<fieldset class="space-y-4 rounded-md border p-3">
				<legend class="px-1 text-sm font-medium">{m.common.english}</legend>
				<p class="text-xs text-muted-foreground">{mb.englishImageHelp}</p>
				<div class="space-y-1.5">
					<Label for="banner-title-en">{mb.bannerTitle}</Label>
					<Input id="banner-title-en" lang="en" bind:value={titleEn} maxlength={100} />
				</div>
				<div class="grid gap-4 sm:grid-cols-[1fr_14rem]">
					<BannerImageField
						id="banner-image-en"
						bind:value={imageEn}
						label={mb.image}
						help={mb.imageHelp}
						aspect="aspect-3/1"
					/>
					<BannerImageField
						id="banner-mobile-en"
						bind:value={mobileImageEn}
						label={mb.mobileImage}
						help={mb.mobileImageHelp}
						aspect="aspect-2/1"
					/>
				</div>
			</fieldset>

			<Dialog.Footer>
				<Button type="button" variant="outline" onclick={() => (open = false)}>
					{m.common.cancel}
				</Button>
				<Button type="submit" disabled={save.isPending}>
					{save.isPending ? m.common.saving : m.common.save}
				</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>
