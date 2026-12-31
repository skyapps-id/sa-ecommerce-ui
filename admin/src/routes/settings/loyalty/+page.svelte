<script lang="ts">
	import { createQuery, useQueryClient } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import CrownIcon from '@lucide/svelte/icons/crown';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import StarIcon from '@lucide/svelte/icons/star';
	import Trash2Icon from '@lucide/svelte/icons/trash-2';
	import type { LoyaltySettings } from '@sa-ecommerce/api';
	import { beforeNavigate } from '$app/navigation';
	import SaveBar from '#lib/components/settings/SaveBar.svelte';
	import SettingsCard from '#lib/components/settings/SettingsCard.svelte';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { Label } from '@sa-ecommerce/ui/components/ui/label/index.js';
	import { Skeleton } from '@sa-ecommerce/ui/components/ui/skeleton/index.js';
	import { Switch } from '@sa-ecommerce/ui/components/ui/switch/index.js';
	import { api, errorMessage, fieldErrors } from '@sa-ecommerce/ui/api.js';
	import { formatRupiah } from '@sa-ecommerce/ui/format.js';
	import {
		loyaltyForm,
		loyaltyInput,
		MAX_TIERS,
		spendFor,
		type LoyaltyForm,
		type TierDraft
	} from '#lib/loyalty.js';
	import { t } from '#lib/i18n/locale.svelte.js';

	const queryClient = useQueryClient();
	const m = $derived(t());
	const ml = $derived(m.loyalty);

	const KEY = ['settings', 'loyalty'];
	const settingsQ = createQuery(() => ({
		queryKey: KEY,
		queryFn: () => api.admin.settings.loyalty()
	}));

	// The form starts from the saved settings, and again after each save.
	let form = $state<LoyaltyForm | null>(null);
	let loadedFrom: LoyaltySettings | undefined;
	$effect(() => {
		if (settingsQ.data && settingsQ.data !== loadedFrom) {
			loadedFrom = settingsQ.data;
			form = loyaltyForm(settingsQ.data);
		}
	});

	let errors = $state<Record<string, string>>({});
	let busy = $state(false);
	let added = 0;

	const dirty = $derived(
		!!form &&
			!!settingsQ.data &&
			JSON.stringify(form) !== JSON.stringify(loyaltyForm(settingsQ.data))
	);

	// Switching tabs is one click, so ask before dropping edits.
	beforeNavigate(({ cancel, type }) => {
		if (dirty && !busy && (type === 'leave' || !confirm(m.settings.leave))) cancel();
	});

	const nameError = (i: number) => {
		const reason = errors[`tiers[${i}].name`];
		return reason && (reason === 'duplicate' ? ml.duplicateName : ml.nameRequired);
	};
	const minError = (i: number) => {
		const reason = errors[`tiers[${i}].min_points`];
		return reason && (reason === 'duplicate' ? ml.duplicateMin : ml.minRequired);
	};

	function reach(f: LoyaltyForm, tier: TierDraft, i: number): string {
		if (i === 0) return ml.startTier;
		const spend = spendFor(f, tier);
		return spend === null ? '' : ml.spend(formatRupiah(spend));
	}

	function add() {
		form?.tiers.push({ key: `new-${++added}`, id: '', name: '', min: '' });
		requestAnimationFrame(() =>
			document.getElementById(`tier-name-${(form?.tiers.length ?? 1) - 1}`)?.focus()
		);
	}

	function remove(i: number) {
		form?.tiers.splice(i, 1);
		errors = {};
	}

	function discard() {
		if (settingsQ.data) form = loyaltyForm(settingsQ.data);
		errors = {};
	}

	async function save(e: SubmitEvent) {
		e.preventDefault();
		if (!form || !dirty) return;
		busy = true;
		errors = {};
		try {
			queryClient.setQueryData(KEY, await api.admin.settings.saveLoyalty(loyaltyInput(form)));
			void queryClient.invalidateQueries({ queryKey: ['customers'] });
			toast.success(ml.saved);
		} catch (e) {
			errors = fieldErrors(e);
			if (Object.keys(errors).length) {
				toast.error(m.storeSettings.failed);
				requestAnimationFrame(() =>
					document.querySelector<HTMLElement>('main [aria-invalid="true"]')?.focus()
				);
			} else toast.error(errorMessage(e));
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
		{#each { length: 2 }, i (i)}<Skeleton class="h-48 w-full rounded-xl" />{/each}
	</div>
{:else}
	<form class="space-y-6" onsubmit={save} novalidate>
		<SettingsCard id="sec-points" icon={StarIcon} title={ml.pointsTitle} help={ml.pointsHelp}>
			<div class="grid gap-x-6 gap-y-5 sm:grid-cols-2">
				<div class="space-y-1.5">
					<Label for="loyalty-amount">{ml.amount}</Label>
					<div class="relative">
						<span
							class="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-muted-foreground"
							aria-hidden="true"
						>
							Rp
						</span>
						<Input
							id="loyalty-amount"
							bind:value={form.amount}
							inputmode="numeric"
							maxlength={13}
							class="pl-9 tabular-nums"
							aria-invalid={!!errors.amount_per_point}
							aria-describedby="loyalty-amount-note"
						/>
					</div>
					<p
						id="loyalty-amount-note"
						class="text-xs {errors.amount_per_point ? 'text-destructive' : 'text-muted-foreground'}"
					>
						{errors.amount_per_point ? ml.amountRequired : ml.amountHelp}
					</p>
				</div>
				<div class="flex items-start justify-between gap-4 rounded-lg border p-4">
					<div class="min-w-0">
						<Label for="loyalty-enabled">{ml.enabled}</Label>
						<p id="loyalty-enabled-note" class="mt-1 text-xs text-muted-foreground">
							{ml.enabledHelp}
						</p>
					</div>
					<Switch
						id="loyalty-enabled"
						bind:checked={form.enabled}
						aria-describedby="loyalty-enabled-note"
					/>
				</div>
			</div>
		</SettingsCard>

		<SettingsCard id="sec-tiers" icon={CrownIcon} title={ml.tiersTitle} help={ml.tiersHelp}>
			<div
				class="hidden grid-cols-[minmax(0,1fr)_10rem_minmax(0,1fr)_2.25rem] gap-3 pb-2 text-xs font-medium text-muted-foreground sm:grid"
				aria-hidden="true"
			>
				<span>{ml.tierName}</span>
				<span>{ml.minPoints}</span>
				<span>{ml.reachedBy}</span>
			</div>
			<ul class="space-y-3">
				{#each form.tiers as tier, i (tier.key)}
					<li
						class="grid grid-cols-[minmax(0,1fr)_2.25rem] items-start gap-3 max-sm:rounded-lg max-sm:border max-sm:p-3 sm:grid-cols-[minmax(0,1fr)_10rem_minmax(0,1fr)_2.25rem]"
					>
						<div class="space-y-1.5 {i === 0 ? 'max-sm:col-span-2' : ''}">
							<Label for="tier-name-{i}" class="sm:sr-only">{ml.tierName}</Label>
							<Input
								id="tier-name-{i}"
								bind:value={tier.name}
								maxlength={30}
								aria-invalid={!!nameError(i)}
								aria-describedby={nameError(i) ? `tier-name-${i}-note` : undefined}
							/>
							{#if nameError(i)}
								<p id="tier-name-{i}-note" class="text-xs text-destructive">{nameError(i)}</p>
							{/if}
						</div>
						<div class="space-y-1.5 max-sm:col-span-2">
							<Label for="tier-min-{i}" class="sm:sr-only">{ml.minPoints}</Label>
							<Input
								id="tier-min-{i}"
								bind:value={tier.min}
								inputmode="numeric"
								maxlength={13}
								disabled={i === 0}
								class="tabular-nums"
								aria-invalid={!!minError(i)}
								aria-describedby={minError(i) ? `tier-min-${i}-note` : undefined}
							/>
							{#if minError(i)}
								<p id="tier-min-{i}-note" class="text-xs text-destructive">{minError(i)}</p>
							{/if}
						</div>
						<p
							class="text-sm text-muted-foreground tabular-nums max-sm:col-span-2 sm:flex sm:min-h-9 sm:items-center"
						>
							{reach(form, tier, i)}
						</p>
						{#if i > 0}
							<Button
								type="button"
								variant="ghost"
								size="icon"
								class="text-destructive hover:text-destructive max-sm:col-start-2 max-sm:row-start-1 max-sm:mt-5"
								aria-label={ml.removeTier(tier.name)}
								title={ml.removeTier(tier.name)}
								onclick={() => remove(i)}
							>
								<Trash2Icon aria-hidden="true" />
							</Button>
						{/if}
					</li>
				{/each}
			</ul>
			{#if form.tiers.length < MAX_TIERS}
				<Button type="button" variant="outline" class="mt-4" onclick={add}>
					<PlusIcon aria-hidden="true" />{ml.addTier}
				</Button>
			{/if}
			<p class="mt-4 text-xs text-muted-foreground">{ml.resetNote}</p>
		</SettingsCard>

		<SaveBar {dirty} saving={busy} ondiscard={discard} />
	</form>
{/if}
