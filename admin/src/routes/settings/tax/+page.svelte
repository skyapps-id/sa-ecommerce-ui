<script lang="ts">
	import { createQuery, useQueryClient } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import { Switch } from '#lib/components/ui/switch/index.js';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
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

<PageHeader title={mt.title} description={mt.description} />

{#if taxQ.isPending}
	<Skeleton class="h-48 w-full max-w-xl" />
{:else if taxQ.isError}
	<p class="text-destructive">{errorMessage(taxQ.error)}</p>
{:else}
	<form class="max-w-xl space-y-5 rounded-xl border bg-card p-5 shadow-xs" onsubmit={save}>
		<div class="flex items-start justify-between gap-4">
			<div class="space-y-1">
				<Label for="tax-enabled">{mt.enabled}</Label>
				<p id="tax-enabled-hint" class="text-sm text-muted-foreground">{mt.enabledHint}</p>
			</div>
			<Switch id="tax-enabled" bind:checked={enabled} aria-describedby="tax-enabled-hint" />
		</div>
		<div class="space-y-1.5">
			<Label for="tax-rate">{mt.rate}</Label>
			<Input
				id="tax-rate"
				inputmode="decimal"
				bind:value={rate}
				class="w-32"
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
		<div class="flex justify-end">
			<Button type="submit" disabled={busy}>{busy ? m.common.saving : m.common.save}</Button>
		</div>
	</form>
{/if}
