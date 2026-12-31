<script lang="ts">
	import { createMutation, createQuery, useQueryClient } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import ImageIcon from '@lucide/svelte/icons/image';
	import LockIcon from '@lucide/svelte/icons/lock';
	import SearchIcon from '@lucide/svelte/icons/search';
	import Trash2Icon from '@lucide/svelte/icons/trash-2';
	import TriangleAlertIcon from '@lucide/svelte/icons/triangle-alert';
	import LoaderCircleIcon from '@lucide/svelte/icons/loader-circle';
	import { formatRupiah, type FlashSale, type FlashVariant } from '@sa-ecommerce/api';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { Label } from '@sa-ecommerce/ui/components/ui/label/index.js';
	import { Switch } from '@sa-ecommerce/ui/components/ui/switch/index.js';
	import { api, ApiError, errorMessage } from '@sa-ecommerce/ui/api.js';
	import {
		checkForm,
		digits,
		discountOf,
		emptyForm,
		formFromSale,
		rowFromVariant,
		toInput,
		type FlashSaleForm,
		type FormProblem
	} from '#lib/flashsales.js';
	import { t } from '#lib/i18n/locale.svelte.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';
	import { may } from '#lib/session.svelte.js';

	interface Props {
		/** Absent on the create page. */
		sale?: FlashSale;
		onSaved: (sale: FlashSale, created: boolean) => void;
	}

	let { sale, onSaved }: Props = $props();

	const queryClient = useQueryClient();
	const m = $derived(t());
	const mf = $derived(m.flashSales);

	let form = $state<FlashSaleForm>(emptyForm());
	let errors = $state<Record<string, string>>({});

	// Load the form again when a newer save of the session arrives.
	let loaded = '';
	$effect(() => {
		const version = sale ? `${sale.id}@${sale.updated_at}` : 'new';
		if (version === loaded) return;
		loaded = version;
		form = sale ? formFromSale(sale) : emptyForm();
		errors = {};
	});

	// Locks follow the server's status (its clock), not this computer's.
	const started = $derived(
		sale
			? sale.status === 'live' || sale.status === 'ended' || new Date(sale.starts_at) <= new Date()
			: false
	);
	const ended = $derived(
		sale ? sale.status === 'ended' || new Date(sale.ends_at) <= new Date() : false
	);

	// Variant search, 300 ms after typing stops.
	let query = $state('');
	let debounced = $state('');
	$effect(() => {
		const q = query.trim();
		const timer = setTimeout(() => (debounced = q), 300);
		return () => clearTimeout(timer);
	});
	const searchQ = createQuery(() => ({
		queryKey: ['variants', debounced],
		queryFn: () => api.admin.flashSales.variants(debounced),
		enabled: debounced !== ''
	}));
	const picked = $derived(new Set(form.items.map((it) => it.variant_id)));

	function add(v: FlashVariant) {
		if (picked.has(v.variant_id)) return;
		form.items.push(rowFromVariant(v));
		query = '';
		debounced = '';
		delete errors.items;
	}

	function removeAt(i: number) {
		form.items.splice(i, 1);
		// Keys like items[3].quota no longer point at the same row.
		errors = Object.fromEntries(Object.entries(errors).filter(([k]) => !k.startsWith('items[')));
	}

	const problemText = (p: FormProblem) => mf.problems[p];

	/** The server's field details, in the admin's language where known. */
	function serverErrors(details: Record<string, string>): Record<string, string> {
		const out: Record<string, string> = {};
		for (const [k, reason] of Object.entries(details)) {
			const field = k.split('.').pop() ?? k;
			out[k] =
				field === 'flash_price' && reason.includes('below')
					? mf.problems.notCheaper
					: field === 'quota' && reason.includes('sold')
						? mf.problems.quotaBelowSold
						: field === 'title'
							? mf.problems.title
							: field === 'ends_at'
								? mf.problems.schedule
								: reason;
		}
		return out;
	}

	const save = createMutation(() => ({
		mutationFn: () => {
			const input = toInput(form);
			return sale
				? api.admin.flashSales.update(sale.id, input)
				: api.admin.flashSales.create(input);
		},
		onSuccess: (saved) => {
			queryClient.invalidateQueries({ queryKey: ['flash-sales'] });
			toast.success(sale ? mf.updated : mf.added);
			onSaved(saved, !sale);
		},
		onError: (e) => {
			if (e instanceof ApiError && e.code === 'FLASH_SALE_OVERLAP') {
				const text = mf.overlap(e.details?.title ?? '');
				errors = { ends_at: text };
				toast.error(text);
				return;
			}
			if (e instanceof ApiError && e.details) errors = serverErrors(e.details);
			toast.error(errorMessage(e));
		}
	}));

	function submit(e: SubmitEvent) {
		e.preventDefault();
		const problems = checkForm(form);
		errors = Object.fromEntries(Object.entries(problems).map(([k, p]) => [k, problemText(p)]));
		if (Object.keys(errors).length > 0) {
			toast.error(mf.fixErrors);
			// Bring the first problem into view.
			queueMicrotask(() => document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
			return;
		}
		save.mutate();
	}

	const totalQuota = $derived(form.items.reduce((n, it) => n + (Number(it.quota) || 0), 0));
	const err = (k: string) => errors[k];
</script>

<form onsubmit={submit} novalidate class="space-y-4">
	<fieldset disabled={!may('promotion.manage')} class="min-w-0 space-y-4">
		{#if ended}
			<p class="flex items-center gap-2 rounded-lg border bg-muted px-4 py-3 text-sm" role="status">
				<LockIcon class="size-4 shrink-0" aria-hidden="true" />{mf.endedNote}
			</p>
		{:else if started}
			<p
				class="flex items-center gap-2 rounded-lg border border-warning/30 bg-warning/10 px-4 py-3 text-sm text-warning-text"
				role="status"
			>
				<LockIcon class="size-4 shrink-0" aria-hidden="true" />{mf.lockedNote}
			</p>
		{/if}

		<section class="rounded-xl border bg-card p-4 shadow-xs" aria-label={mf.sessionTitle}>
			<div class="grid gap-x-4 gap-y-3 sm:grid-cols-2 lg:grid-cols-4">
				<div class="space-y-1.5">
					<Label for="fs-title">{mf.name}</Label>
					<Input
						id="fs-title"
						bind:value={form.title}
						oninput={() => delete errors.title}
						maxlength={100}
						disabled={ended}
						aria-invalid={err('title') ? 'true' : undefined}
						aria-describedby="fs-title-help"
					/>
					<p
						id="fs-title-help"
						class={cn('text-xs', err('title') ? 'text-destructive' : 'text-muted-foreground')}
					>
						{err('title') ?? mf.nameHelp}
					</p>
				</div>
				<div class="space-y-1.5">
					<Label for="fs-starts">{mf.starts}</Label>
					<Input
						id="fs-starts"
						type="datetime-local"
						bind:value={form.starts}
						oninput={() => delete errors.ends_at}
						disabled={started}
						aria-describedby="fs-time-help"
					/>
					<p id="fs-time-help" class="text-xs text-muted-foreground">{mf.timeHelp}</p>
				</div>
				<div class="space-y-1.5">
					<Label for="fs-ends">{mf.ends}</Label>
					<Input
						id="fs-ends"
						type="datetime-local"
						bind:value={form.ends}
						oninput={() => delete errors.ends_at}
						disabled={ended}
						aria-invalid={err('ends_at') ? 'true' : undefined}
						aria-describedby={err('ends_at') ? 'fs-ends-error' : 'fs-time-help'}
					/>
					{#if err('ends_at')}<p id="fs-ends-error" class="text-xs text-destructive">
							{err('ends_at')}
						</p>{/if}
				</div>
				<div class="space-y-1.5">
					<Label for="fs-active">{mf.active}</Label>
					<div class="flex h-9 items-center">
						<Switch
							id="fs-active"
							bind:checked={form.active}
							disabled={ended}
							aria-describedby="fs-active-help"
						/>
					</div>
					<p id="fs-active-help" class="text-xs text-muted-foreground">{mf.activeHelp}</p>
				</div>
			</div>
		</section>

		<section
			class="space-y-4 rounded-xl border bg-card p-4 shadow-xs"
			aria-label={mf.productsTitle}
		>
			<div>
				<h2 class="font-semibold">{mf.productsTitle}</h2>
				<p class="text-sm text-muted-foreground">{mf.productsHelp}</p>
			</div>
			{#if !ended}
				<div class="relative">
					<SearchIcon
						class="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
						aria-hidden="true"
					/>
					<Input
						type="search"
						bind:value={query}
						placeholder={mf.search}
						aria-label={mf.search}
						class="pl-9"
						autocomplete="off"
					/>
				</div>
				{#if debounced}
					<div class="max-h-80 overflow-y-auto rounded-lg border" aria-live="polite">
						{#if searchQ.isPending}
							<p class="flex items-center gap-2 p-3 text-sm text-muted-foreground">
								<LoaderCircleIcon class="size-4 animate-spin" aria-hidden="true" />{mf.searching}
							</p>
						{:else if (searchQ.data?.list ?? []).length === 0}
							<p class="p-3 text-sm text-muted-foreground">{mf.noResults}</p>
						{:else}
							<ul class="divide-y">
								{#each searchQ.data?.list ?? [] as v (v.variant_id)}
									<li>
										<button
											type="button"
											class="flex w-full cursor-pointer items-center gap-3 p-2.5 text-left transition-colors hover:bg-accent disabled:cursor-not-allowed disabled:opacity-60"
											disabled={picked.has(v.variant_id)}
											onclick={() => add(v)}
										>
											<span class="size-10 shrink-0 overflow-hidden rounded-md bg-muted">
												{#if v.image_url}
													<img
														src={v.image_url}
														alt=""
														class="size-full object-cover"
														loading="lazy"
													/>
												{:else}
													<span class="grid size-full place-items-center">
														<ImageIcon class="size-4 text-muted-foreground" aria-hidden="true" />
													</span>
												{/if}
											</span>
											<span class="min-w-0 flex-1">
												<span class="block truncate text-sm font-medium">
													{v.product_name}{v.variant_label ? ` · ${v.variant_label}` : ''}
												</span>
												<span class="block truncate text-xs text-muted-foreground">
													{v.sku} · {mf.stock(v.available)}{v.for_sale ? '' : ` · ${mf.notForSale}`}
												</span>
											</span>
											<span class="shrink-0 text-right text-sm tabular-nums">
												{#if picked.has(v.variant_id)}
													<span class="text-xs text-muted-foreground">{mf.picked}</span>
												{:else}
													{formatRupiah(v.price)}
												{/if}
											</span>
										</button>
									</li>
								{/each}
							</ul>
						{/if}
					</div>
				{/if}
			{/if}

			{#if form.items.length === 0}
				<p
					class={cn(
						'rounded-lg border border-dashed p-6 text-center text-sm',
						err('items') ? 'border-destructive text-destructive' : 'text-muted-foreground'
					)}
				>
					{err('items') ?? mf.emptyItems}
				</p>
			{:else}
				{#if err('items')}
					<p class="text-sm text-destructive">{err('items')}</p>
				{/if}
				<!-- One table; on phones each row stacks and shows its own labels. -->
				<div class="rounded-lg border">
					<div
						class="hidden gap-3 border-b px-3 py-2 text-sm font-medium text-muted-foreground md:grid md:grid-cols-[minmax(0,1fr)_8.5rem_6rem_6.5rem_2.25rem]"
						aria-hidden="true"
					>
						<span>{mf.productsTitle}</span>
						<span class="text-right">{mf.flashPrice}</span>
						<span class="text-right">{mf.quota}</span>
						<span class="text-right">{mf.limit}</span>
						<span></span>
					</div>
					<ul>
						{#each form.items as it, i (it.variant_id)}
							<li
								class="grid gap-3 border-b px-3 py-2.5 last:border-b-0 md:grid-cols-[minmax(0,1fr)_8.5rem_6rem_6.5rem_2.25rem] md:items-start"
							>
								<div class="flex min-w-0 items-start gap-3">
									<span class="size-12 shrink-0 overflow-hidden rounded-md bg-muted">
										{#if it.image_url}
											<img
												src={it.image_url}
												alt=""
												class="size-full object-cover"
												loading="lazy"
											/>
										{:else}
											<span class="grid size-full place-items-center">
												<ImageIcon class="size-4 text-muted-foreground" aria-hidden="true" />
											</span>
										{/if}
									</span>
									<div class="min-w-0 flex-1">
										<p class="truncate text-sm font-medium">
											{it.product_name}{it.variant_label ? ` · ${it.variant_label}` : ''}
										</p>
										<p class="truncate text-xs text-muted-foreground">{it.sku}</p>
										<p class="mt-0.5 text-xs text-muted-foreground">
											{mf.normalPrice}: <span class="tabular-nums">{formatRupiah(it.price)}</span>
											· {mf.stock(it.available)}
										</p>
										{#if it.sold > 0}
											<p class="mt-0.5 text-xs font-medium text-primary">{mf.sold}: {it.sold}</p>
										{/if}
										{#if !it.for_sale}
											<p class="mt-0.5 text-xs text-warning-text">{mf.notForSale}</p>
										{/if}
									</div>
									<Button
										variant="ghost"
										size="icon-sm"
										class="-mt-1 -mr-1 text-muted-foreground hover:text-destructive md:hidden"
										disabled={it.sold > 0 || ended}
										title={it.sold > 0 ? mf.cannotRemove : undefined}
										onclick={() => removeAt(i)}
										aria-label={mf.removeItem(it.product_name)}
									>
										<Trash2Icon aria-hidden="true" />
									</Button>
								</div>

								<div class="grid grid-cols-3 gap-2 md:contents">
									<div class="space-y-1">
										<Label for="fp-{i}" class="text-xs md:sr-only">{mf.flashPrice}</Label>
										<div class="relative">
											<Input
												id="fp-{i}"
												inputmode="numeric"
												value={it.flash_price}
												oninput={(e) => (it.flash_price = digits(e.currentTarget.value))}
												disabled={ended || (started && !!it.id)}
												aria-invalid={err(`items[${i}].flash_price`) ? 'true' : undefined}
												class="text-right font-mono"
											/>
										</div>
										{#if discountOf(it) !== null}
											<p class="text-xs font-semibold text-primary md:text-right">
												{mf.off(discountOf(it) ?? 0)}
											</p>
										{/if}
										{#if err(`items[${i}].flash_price`)}
											<p class="text-xs text-destructive">{err(`items[${i}].flash_price`)}</p>
										{/if}
									</div>
									<div class="space-y-1">
										<Label for="fq-{i}" class="text-xs md:sr-only">{mf.quota}</Label>
										<Input
											id="fq-{i}"
											inputmode="numeric"
											value={it.quota}
											oninput={(e) => (it.quota = digits(e.currentTarget.value))}
											disabled={ended}
											aria-invalid={err(`items[${i}].quota`) ? 'true' : undefined}
											class="text-right font-mono"
										/>
										{#if err(`items[${i}].quota`)}
											<p class="text-xs text-destructive">{err(`items[${i}].quota`)}</p>
										{:else if Number(it.quota) - it.sold > it.available}
											<p class="flex items-center gap-1 text-xs text-warning-text">
												<TriangleAlertIcon
													class="size-3 shrink-0"
													aria-hidden="true"
												/>{mf.overStock(it.available)}
											</p>
										{/if}
									</div>
									<div class="space-y-1">
										<Label for="fl-{i}" class="text-xs md:sr-only">{mf.limit}</Label>
										<Input
											id="fl-{i}"
											inputmode="numeric"
											value={it.limit}
											placeholder={mf.limitPlaceholder}
											oninput={(e) => (it.limit = digits(e.currentTarget.value))}
											disabled={ended}
											aria-invalid={err(`items[${i}].per_customer_limit`) ? 'true' : undefined}
											class="text-right font-mono"
										/>
										{#if err(`items[${i}].per_customer_limit`)}
											<p class="text-xs text-destructive">
												{err(`items[${i}].per_customer_limit`)}
											</p>
										{/if}
									</div>
								</div>

								<Button
									variant="ghost"
									size="icon-sm"
									class="mt-1 hidden text-muted-foreground hover:text-destructive md:inline-flex"
									disabled={it.sold > 0 || ended}
									title={it.sold > 0 ? mf.cannotRemove : undefined}
									onclick={() => removeAt(i)}
									aria-label={mf.removeItem(it.product_name)}
								>
									<Trash2Icon aria-hidden="true" />
								</Button>
							</li>
						{/each}
					</ul>
				</div>
				<p class="text-xs text-muted-foreground">{mf.limitHelp}</p>
			{/if}
		</section>

		<section
			class="ml-auto w-full rounded-xl border bg-card shadow-xs md:max-w-md"
			aria-labelledby="fs-summary"
		>
			<div class="space-y-3 p-4 text-sm">
				<h2 id="fs-summary" class="text-base font-semibold">{mf.summary}</h2>
				<div class="flex justify-between gap-2 text-muted-foreground tabular-nums">
					<span>{mf.summaryItems(form.items.length)}</span>
					<span>{mf.summaryQuota(totalQuota)}</span>
				</div>
			</div>
			{#if !ended && may('promotion.manage')}
				<div class="flex justify-end border-t p-4">
					<Button type="submit" disabled={save.isPending}>
						{#if save.isPending}<LoaderCircleIcon class="animate-spin" aria-hidden="true" />{/if}
						{save.isPending ? mf.saving : mf.save}
					</Button>
				</div>
			{/if}
		</section>
	</fieldset>
</form>
