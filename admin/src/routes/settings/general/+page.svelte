<script lang="ts">
	import { createQuery, useQueryClient } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import PercentIcon from '@lucide/svelte/icons/percent';
	import { beforeNavigate } from '$app/navigation';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import { Switch } from '#lib/components/ui/switch/index.js';
	import { api, errorMessage, fieldErrors } from '#lib/api.js';
	import { decimalInput } from '#lib/stock.js';
	import { t } from '#lib/i18n/locale.svelte.js';
	import { cn } from '#lib/utils.js';

	const queryClient = useQueryClient();
	const m = $derived(t());
	const mt = $derived(m.tax);

	const taxQ = createQuery(() => ({
		queryKey: ['purchasing', 'tax'],
		queryFn: () => api.admin.purchasing.tax()
	}));

	let enabled = $state(false);
	let rate = $state('');
	let filled = false;
	let errors = $state<Record<string, string>>({});
	let busy = $state(false);

	$effect(() => {
		const d = taxQ.data;
		if (!d || filled) return;
		filled = true;
		enabled = d.tax_enabled;
		rate = d.purchase_tax_rate;
	});

	const dirty = $derived(
		!!taxQ.data &&
			(enabled !== taxQ.data.tax_enabled ||
				(decimalInput(rate) || rate.trim()) !== taxQ.data.purchase_tax_rate)
	);

	// Switching tabs is one click, so ask before dropping edits.
	beforeNavigate(({ cancel, type }) => {
		if (dirty && !busy && (type === 'leave' || !confirm(m.settings.leave))) cancel();
	});

	async function save(e: SubmitEvent) {
		e.preventDefault();
		busy = true;
		errors = {};
		try {
			const saved = await api.admin.purchasing.saveTax({
				tax_enabled: enabled,
				purchase_tax_rate: decimalInput(rate) || rate.trim()
			});
			queryClient.setQueryData(['purchasing', 'tax'], saved);
			rate = saved.purchase_tax_rate;
			toast.success(mt.saved);
		} catch (err) {
			errors = fieldErrors(err);
			toast.error(errorMessage(err));
		} finally {
			busy = false;
		}
	}
</script>

{#if taxQ.isPending}
	<Skeleton class="h-56 w-full rounded-xl" />
{:else if taxQ.isError}
	<p class="text-destructive">{errorMessage(taxQ.error)}</p>
{:else}
	<form
		class="overflow-hidden rounded-xl border bg-card"
		aria-labelledby="sec-tax"
		onsubmit={save}
		novalidate
	>
		<header class="flex items-start gap-3 border-b px-5 py-4 sm:px-6">
			<span class="grid size-10 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
				<PercentIcon class="size-5" aria-hidden="true" />
			</span>
			<div class="min-w-0 space-y-0.5">
				<h2 id="sec-tax" class="font-semibold">{mt.title}</h2>
				<p class="text-sm text-muted-foreground">{mt.description}</p>
			</div>
		</header>
		<div class="grid gap-x-8 gap-y-5 p-5 sm:p-6 md:grid-cols-2">
			<div class="flex items-start justify-between gap-4">
				<div class="space-y-1">
					<Label for="tax-enabled">{mt.enabled}</Label>
					<p id="tax-enabled-hint" class="text-xs text-muted-foreground">{mt.enabledHint}</p>
				</div>
				<Switch id="tax-enabled" bind:checked={enabled} aria-describedby="tax-enabled-hint" />
			</div>
			<div class="space-y-1.5">
				<Label for="tax-rate">{mt.rate}</Label>
				<Input
					id="tax-rate"
					inputmode="decimal"
					bind:value={rate}
					aria-invalid={!!errors.purchase_tax_rate}
					aria-describedby="tax-rate-hint"
				/>
				<p
					id="tax-rate-hint"
					class={cn(
						'text-xs',
						errors.purchase_tax_rate ? 'text-destructive' : 'text-muted-foreground'
					)}
				>
					{errors.purchase_tax_rate ? m.fields.fallback : mt.rateHint}
				</p>
			</div>
		</div>
		<div class="flex justify-end border-t px-5 py-3 sm:px-6">
			<Button type="submit" disabled={busy || !dirty} class="max-sm:w-full sm:min-w-32">
				{busy ? m.common.saving : m.common.save}
			</Button>
		</div>
	</form>
{/if}
