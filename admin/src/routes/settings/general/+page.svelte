<script lang="ts">
	import { createQuery, useQueryClient } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import ContactIcon from '@lucide/svelte/icons/contact';
	import MessageSquareTextIcon from '@lucide/svelte/icons/message-square-text';
	import PaletteIcon from '@lucide/svelte/icons/palette';
	import PercentIcon from '@lucide/svelte/icons/percent';
	import Share2Icon from '@lucide/svelte/icons/share-2';
	import StoreIcon from '@lucide/svelte/icons/store';
	import type { StoreProfile, TaxSettings } from '@sa-ecommerce/api';
	import { beforeNavigate } from '$app/navigation';
	import BannerImageField from '#lib/components/banners/BannerImageField.svelte';
	import ColorField from '#lib/components/settings/ColorField.svelte';
	import SaveBar from '#lib/components/settings/SaveBar.svelte';
	import SettingField from '#lib/components/settings/SettingField.svelte';
	import SettingsCard from '#lib/components/settings/SettingsCard.svelte';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Label } from '@sa-ecommerce/ui/components/ui/label/index.js';
	import { Skeleton } from '@sa-ecommerce/ui/components/ui/skeleton/index.js';
	import { Switch } from '@sa-ecommerce/ui/components/ui/switch/index.js';
	import { api, errorMessage, fieldErrors } from '@sa-ecommerce/ui/api.js';
	import { setBrand } from '@sa-ecommerce/ui/brand.svelte.js';
	import { decimalInput } from '#lib/stock.js';
	import { profileForm, storeError, type ProfileForm } from '#lib/store.js';
	import { t } from '#lib/i18n/locale.svelte.js';

	const queryClient = useQueryClient();
	const m = $derived(t());
	const ms = $derived(m.storeSettings);
	const mt = $derived(m.tax);
	const mr = $derived(m.reviews);

	const STORE_KEY = ['settings', 'store'];
	const TAX_KEY = ['purchasing', 'tax'];
	const REVIEWS_KEY = ['settings', 'reviews'];
	const storeQ = createQuery(() => ({
		queryKey: STORE_KEY,
		queryFn: () => api.admin.settings.store()
	}));
	const taxQ = createQuery(() => ({
		queryKey: TAX_KEY,
		queryFn: () => api.admin.purchasing.tax()
	}));
	const reviewsQ = createQuery(() => ({
		queryKey: REVIEWS_KEY,
		queryFn: () => api.admin.settings.reviews()
	}));
	const failed = $derived(storeQ.error ?? taxQ.error ?? reviewsQ.error);

	// Each form starts from the saved settings, and again after each save.
	let form = $state<ProfileForm | null>(null);
	let tax = $state<TaxSettings | null>(null);
	let showReviews = $state<boolean | null>(null);
	let storeFrom: StoreProfile | undefined;
	let taxFrom: TaxSettings | undefined;
	$effect(() => {
		if (storeQ.data && storeQ.data !== storeFrom) {
			storeFrom = storeQ.data;
			form = profileForm(storeQ.data);
		}
	});
	$effect(() => {
		if (taxQ.data && taxQ.data !== taxFrom) {
			taxFrom = taxQ.data;
			tax = { ...taxQ.data };
		}
	});

	$effect(() => {
		if (reviewsQ.data) showReviews = reviewsQ.data.enabled;
	});

	// A link to one card (#sec-reviews) arrives before the cards are there.
	const ready = $derived(!!form && !!tax && showReviews !== null);
	$effect(() => {
		if (ready && location.hash)
			document.getElementById(location.hash.slice(1))?.scrollIntoView({ block: 'center' });
	});

	let errors = $state<Record<string, string>>({});
	let busy = $state(false);
	const err = (key: string) => (errors[key] ? storeError(key, errors[key], ms.errors) : undefined);

	const storeDirty = $derived(
		!!form && !!storeQ.data && JSON.stringify(form) !== JSON.stringify(profileForm(storeQ.data))
	);
	const taxDirty = $derived(
		!!tax &&
			!!taxQ.data &&
			(tax.tax_enabled !== taxQ.data.tax_enabled ||
				tax.purchase_tax_rate !== taxQ.data.purchase_tax_rate)
	);
	const reviewsDirty = $derived(!!reviewsQ.data && showReviews !== reviewsQ.data.enabled);
	const dirty = $derived(storeDirty || taxDirty || reviewsDirty);

	// Switching tabs is one click, so ask before dropping edits.
	beforeNavigate(({ cancel, type }) => {
		if (dirty && !busy && (type === 'leave' || !confirm(m.settings.leave))) cancel();
	});

	function discard() {
		if (storeQ.data) form = profileForm(storeQ.data);
		if (taxQ.data) tax = { ...taxQ.data };
		if (reviewsQ.data) showReviews = reviewsQ.data.enabled;
		errors = {};
	}

	async function save(e: SubmitEvent) {
		e.preventDefault();
		if (!form || !tax || showReviews === null || !dirty) return;
		busy = true;
		errors = {};
		try {
			if (storeDirty) {
				const saved = await api.admin.settings.saveStore(form);
				queryClient.setQueryData(STORE_KEY, saved);
				setBrand(saved);
			}
			if (taxDirty) {
				const rate = tax.purchase_tax_rate;
				queryClient.setQueryData(
					TAX_KEY,
					await api.admin.purchasing.saveTax({
						tax_enabled: tax.tax_enabled,
						purchase_tax_rate: decimalInput(rate) || rate.trim()
					})
				);
			}
			if (reviewsDirty) {
				queryClient.setQueryData(
					REVIEWS_KEY,
					await api.admin.settings.saveReviews({ enabled: showReviews })
				);
			}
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

{#if failed}
	<div class="rounded-xl border border-destructive/30 bg-destructive/5 p-6 text-sm">
		<p class="text-destructive">{errorMessage(failed)}</p>
		<Button
			variant="outline"
			class="mt-3"
			onclick={() => {
				void storeQ.refetch();
				void taxQ.refetch();
				void reviewsQ.refetch();
			}}
		>
			{m.common.retry}
		</Button>
	</div>
{:else if !form || !tax || showReviews === null}
	<div class="space-y-6">
		{#each { length: 3 }, i (i)}<Skeleton class="h-56 w-full rounded-xl" />{/each}
	</div>
{:else}
	<form class="space-y-6" onsubmit={save} novalidate>
		<SettingsCard
			id="sec-identity"
			icon={StoreIcon}
			title={ms.identityTitle}
			help={ms.identityHelp}
		>
			<div class="space-y-5">
				<div class="grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-6">
					<SettingField
						id="st-name"
						label={ms.name}
						bind:value={form.name}
						maxlength={60}
						error={err('name')}
						class="sm:col-span-2"
					/>
					<SettingField
						id="st-tagline"
						label={ms.tagline}
						bind:value={form.tagline}
						maxlength={100}
						error={err('tagline')}
						class="lg:col-span-2"
					/>
					<SettingField
						id="st-tagline-en"
						label={ms.inEnglish(ms.tagline)}
						bind:value={form.translations.en.tagline}
						maxlength={100}
						lang="en"
						placeholder={ms.englishEmpty}
						error={err('translations.en.tagline')}
						class="lg:col-span-2"
					/>
					<SettingField
						id="st-desc"
						label={ms.description}
						bind:value={form.description}
						maxlength={300}
						rows={5}
						error={err('description')}
						class="lg:col-span-3"
					/>
					<SettingField
						id="st-desc-en"
						label={ms.inEnglish(ms.description)}
						bind:value={form.translations.en.description}
						maxlength={300}
						rows={5}
						lang="en"
						placeholder={ms.englishEmpty}
						error={err('translations.en.description')}
						class="lg:col-span-3"
					/>
				</div>
				<div class="grid items-start gap-x-4 gap-y-5 border-t pt-5 sm:grid-cols-2">
					<div class="space-y-3">
						<BannerImageField
							id="st-logo"
							bind:value={form.logo_url}
							label={ms.logo}
							help={ms.logoHelp}
							aspect="h-24 p-2"
							fit="contain"
							error={err('logo_url')}
						/>
						{#if form.logo_url}
							<div class="flex items-center justify-between gap-3">
								<Label for="st-show-name">{ms.showName}</Label>
								<Switch id="st-show-name" bind:checked={form.show_name} />
							</div>
						{/if}
					</div>
					<BannerImageField
						id="st-icon"
						bind:value={form.icon_url}
						label={ms.icon}
						help={ms.iconHelp}
						aspect="size-24 p-1"
						fit="contain"
						error={err('icon_url')}
					/>
				</div>
			</div>
		</SettingsCard>

		<SettingsCard id="sec-color" icon={PaletteIcon} title={ms.colorTitle} help={ms.colorHelp}>
			<ColorField
				bind:value={form.theme_color}
				bind:header={form.header_color}
				bind:footer={form.footer_color}
				name={form.name}
				logo={form.logo_url}
				showName={form.show_name}
			/>
		</SettingsCard>

		<SettingsCard id="sec-contact" icon={ContactIcon} title={ms.contactTitle} help={ms.contactHelp}>
			<div class="grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-3">
				<SettingField
					id="st-whatsapp"
					label={ms.whatsapp}
					bind:value={form.whatsapp}
					type="tel"
					maxlength={25}
					placeholder="0812…"
					error={err('whatsapp')}
				/>
				<SettingField
					id="st-phone"
					label={ms.phone}
					bind:value={form.phone}
					type="tel"
					maxlength={25}
					error={err('phone')}
				/>
				<SettingField
					id="st-email"
					label={ms.email}
					bind:value={form.email}
					type="email"
					maxlength={254}
					error={err('email')}
					class="sm:col-span-2 lg:col-span-1"
				/>
				<SettingField
					id="st-address"
					label={ms.address}
					bind:value={form.address}
					maxlength={300}
					error={err('address')}
					class="sm:col-span-2 lg:col-span-1"
				/>
				<SettingField
					id="st-hours"
					label={ms.hours}
					bind:value={form.hours}
					maxlength={100}
					placeholder={ms.hoursExample}
					error={err('hours')}
				/>
				<SettingField
					id="st-hours-en"
					label={ms.inEnglish(ms.hours)}
					bind:value={form.translations.en.hours}
					maxlength={100}
					lang="en"
					placeholder={ms.englishEmpty}
					error={err('translations.en.hours')}
				/>
			</div>
		</SettingsCard>

		<SettingsCard id="sec-social" icon={Share2Icon} title={ms.socialTitle} help={ms.socialHelp}>
			<div class="grid items-start gap-4 sm:grid-cols-2">
				<SettingField
					id="st-instagram"
					label="Instagram"
					bind:value={form.instagram}
					maxlength={300}
					placeholder="@"
					error={err('instagram')}
				/>
				<SettingField
					id="st-tiktok"
					label="TikTok"
					bind:value={form.tiktok}
					maxlength={300}
					placeholder="@"
					error={err('tiktok')}
				/>
				<SettingField
					id="st-facebook"
					label="Facebook"
					bind:value={form.facebook}
					maxlength={300}
					error={err('facebook')}
				/>
				<SettingField
					id="st-youtube"
					label="YouTube"
					bind:value={form.youtube}
					maxlength={300}
					placeholder="@"
					error={err('youtube')}
				/>
			</div>
		</SettingsCard>

		<SettingsCard
			id="sec-reviews"
			icon={MessageSquareTextIcon}
			title={mr.settingsTitle}
			help={mr.settingsNote}
		>
			<div class="flex items-start justify-between gap-4">
				<div class="min-w-0 space-y-1">
					<Label for="reviews-enabled">{mr.enabled}</Label>
					<p id="reviews-enabled-note" class="text-xs text-muted-foreground">{mr.enabledHelp}</p>
				</div>
				<Switch
					id="reviews-enabled"
					bind:checked={showReviews}
					aria-describedby="reviews-enabled-note"
				/>
			</div>
		</SettingsCard>

		<SettingsCard id="sec-tax" icon={PercentIcon} title={mt.title} help={mt.description}>
			<div class="grid gap-x-8 gap-y-5 md:grid-cols-2">
				<div class="flex items-start justify-between gap-4">
					<div class="space-y-1">
						<Label for="tax-enabled">{mt.enabled}</Label>
						<p id="tax-enabled-hint" class="text-xs text-muted-foreground">{mt.enabledHint}</p>
					</div>
					<Switch
						id="tax-enabled"
						bind:checked={tax.tax_enabled}
						aria-describedby="tax-enabled-hint"
					/>
				</div>
				<SettingField
					id="tax-rate"
					label={mt.rate}
					bind:value={tax.purchase_tax_rate}
					inputmode="decimal"
					help={mt.rateHint}
					error={err('purchase_tax_rate')}
				/>
			</div>
		</SettingsCard>

		<SaveBar {dirty} saving={busy} ondiscard={discard} />
	</form>
{/if}
