<script lang="ts">
	import { createQuery } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import TriangleAlertIcon from '@lucide/svelte/icons/triangle-alert';
	import type { PurgeScope } from '@sa-ecommerce/api';
	import { formatRupiah } from '@sa-ecommerce/ui/format.js';
	import { brand } from '@sa-ecommerce/ui/brand.svelte.js';
	import * as Dialog from '@sa-ecommerce/ui/components/ui/dialog/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { Label } from '@sa-ecommerce/ui/components/ui/label/index.js';
	import { Skeleton } from '@sa-ecommerce/ui/components/ui/skeleton/index.js';
	import { Switch } from '@sa-ecommerce/ui/components/ui/switch/index.js';
	import { api, errorMessage, fieldErrors } from '@sa-ecommerce/ui/api.js';
	import { purged } from '#lib/data.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';

	interface Props {
		open: boolean;
		scope: PurgeScope;
		/** The job has started. */
		onstarted: () => void;
	}
	let { open = $bindable(), scope, onstarted }: Props = $props();

	const m = $derived(t());
	const md = $derived(m.data);
	const texts = $derived(md.scopes[scope]);
	const count = (n: number) => n.toLocaleString(locale.current === 'id' ? 'id-ID' : 'en-US');

	// The dialog is made anew each time it opens, and so are its counts.
	const previewQ = createQuery(() => ({
		queryKey: ['data', 'purge'],
		queryFn: () => api.admin.data.preview(),
		gcTime: 0
	}));
	const preview = $derived(previewQ.data);
	const rows = $derived(preview ? purged(preview.counts, scope) : []);
	const warnings = $derived(
		preview
			? [
					preview.open_orders > 0 && md.openOrders(count(preview.open_orders)),
					Number(preview.payable) > 0 && md.payable(formatRupiah(preview.payable)),
					Number(preview.clearing) > 0 && md.clearing(formatRupiah(preview.clearing))
				].filter((w) => w !== false)
			: []
	);

	let keepStock = $state(true);
	let keepCash = $state(true);
	let resetNumbers = $state(true);
	let password = $state('');
	let storeName = $state('');
	let errors = $state<Record<string, string>>({});
	let busy = $state(false);

	const ready = $derived(!!preview && !!password && storeName.trim() === brand.name.trim());

	async function submit(e: SubmitEvent) {
		e.preventDefault();
		if (!ready || busy) return;
		busy = true;
		errors = {};
		try {
			const some = scope === 'transactions';
			await api.admin.data.purge({
				scope,
				keep_stock: some && keepStock,
				keep_cash: some && keepCash,
				reset_numbers: some && resetNumbers,
				password,
				store_name: storeName.trim()
			});
			open = false;
			onstarted();
		} catch (err) {
			errors = fieldErrors(err);
			if (!errors.password && !errors.store_name) toast.error(errorMessage(err));
		} finally {
			busy = false;
		}
	}
</script>

{#snippet choice(
	id: string,
	label: string,
	help: string,
	get: () => boolean,
	set: (v: boolean) => void
)}
	<div class="flex items-start justify-between gap-4 py-3 first:pt-0 last:pb-0">
		<div class="min-w-0 space-y-1">
			<Label for={id}>{label}</Label>
			<p id="{id}-note" class="text-xs text-muted-foreground">{help}</p>
		</div>
		<Switch {id} bind:checked={get, set} aria-describedby="{id}-note" />
	</div>
{/snippet}

<Dialog.Root bind:open>
	<Dialog.Content class="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg">
		<Dialog.Header>
			<Dialog.Title>{texts.title}</Dialog.Title>
			<Dialog.Description>{md.resetHelp}</Dialog.Description>
		</Dialog.Header>

		{#if previewQ.isError}
			<p class="text-sm text-destructive">{errorMessage(previewQ.error)}</p>
			<Button variant="outline" size="sm" class="w-fit" onclick={() => previewQ.refetch()}>
				{m.common.retry}
			</Button>
		{:else if !preview}
			<Skeleton class="h-64 w-full" />
		{:else}
			<form class="min-w-0 space-y-5" onsubmit={submit} novalidate>
				<section aria-labelledby="purge-counts">
					<h3 id="purge-counts" class="text-sm font-medium">{md.willDelete}</h3>
					{#if rows.length === 0}
						<p class="mt-2 text-sm text-muted-foreground">{md.nothing}</p>
					{:else}
						<dl class="mt-2 grid grid-cols-2 gap-x-8 rounded-lg bg-muted/50 px-4 py-2 text-sm">
							{#each rows as r (r.key)}
								<div class="flex items-baseline justify-between gap-2 py-1">
									<dt class="text-muted-foreground">{md.counts[r.key]}</dt>
									<dd class="font-medium tabular-nums">{count(r.rows)}</dd>
								</div>
							{/each}
						</dl>
					{/if}
				</section>

				{#if warnings.length > 0}
					<div class="flex gap-3 rounded-lg border border-warning/40 bg-warning/10 p-3 text-sm">
						<TriangleAlertIcon
							class="mt-0.5 size-4 shrink-0 text-warning-text"
							aria-hidden="true"
						/>
						<div class="min-w-0">
							<p class="font-medium">{md.warnings}</p>
							<ul class="mt-1 list-disc space-y-0.5 pl-4">
								{#each warnings as w (w)}<li>{w}</li>{/each}
							</ul>
						</div>
					</div>
				{/if}

				{#if scope === 'transactions'}
					<div class="divide-y">
						{@render choice(
							'purge-stock',
							md.keepStock,
							md.keepStockHelp(formatRupiah(preview.stock_value)),
							() => keepStock,
							(v) => (keepStock = v)
						)}
						{@render choice(
							'purge-cash',
							md.keepCash,
							md.keepCashHelp,
							() => keepCash,
							(v) => (keepCash = v)
						)}
						{@render choice(
							'purge-numbers',
							md.resetNumbers,
							md.resetNumbersHelp,
							() => resetNumbers,
							(v) => (resetNumbers = v)
						)}
					</div>
					{#if preview.bookkeeping}
						<p class="text-sm text-muted-foreground">{md.bookkeeping}</p>
					{/if}
				{/if}

				<div class="space-y-4 border-t pt-5">
					<div class="space-y-1.5">
						<Label for="purge-name">{md.storeName(brand.name)}</Label>
						<Input
							id="purge-name"
							bind:value={storeName}
							autocomplete="off"
							spellcheck={false}
							aria-invalid={!!errors.store_name}
							aria-describedby={errors.store_name ? 'purge-name-error' : undefined}
						/>
						{#if errors.store_name}
							<p id="purge-name-error" class="text-xs text-destructive">{md.wrongName}</p>
						{/if}
					</div>
					<div class="space-y-1.5">
						<Label for="purge-password">{md.password}</Label>
						<Input
							id="purge-password"
							type="password"
							bind:value={password}
							autocomplete="current-password"
							aria-invalid={!!errors.password}
							aria-describedby={errors.password ? 'purge-password-error' : undefined}
						/>
						{#if errors.password}
							<p id="purge-password-error" class="text-xs text-destructive">{md.wrongPassword}</p>
						{/if}
					</div>
				</div>

				<Dialog.Footer>
					<Button type="button" variant="outline" onclick={() => (open = false)}>
						{m.common.cancel}
					</Button>
					<Button type="submit" variant="destructive" disabled={!ready || busy}>
						{texts.action}
					</Button>
				</Dialog.Footer>
			</form>
		{/if}
	</Dialog.Content>
</Dialog.Root>
