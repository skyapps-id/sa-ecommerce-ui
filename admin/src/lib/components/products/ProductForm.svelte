<script lang="ts">
	import { untrack } from 'svelte';
	import { createMutation, createQuery, useQueryClient } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import Trash2Icon from '@lucide/svelte/icons/trash-2';
	import { SHOPS, type Product, type ProductInput, type ProductStatus } from '@sa-ecommerce/api';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { Label } from '@sa-ecommerce/ui/components/ui/label/index.js';
	import { Switch } from '@sa-ecommerce/ui/components/ui/switch/index.js';
	import { Textarea } from '@sa-ecommerce/ui/components/ui/textarea/index.js';
	import SpecEditor from './SpecEditor.svelte';
	import ImageManager from './ImageManager.svelte';
	import StockAdjustDialog from './StockAdjustDialog.svelte';
	import StockHistoryDialog from './StockHistoryDialog.svelte';
	import VariantUnitsDialog from './VariantUnitsDialog.svelte';
	import type { CostMethod } from '@sa-ecommerce/api';
	import HistoryIcon from '@lucide/svelte/icons/history';
	import { api, errorMessage, fieldErrors as serverFieldErrors } from '@sa-ecommerce/ui/api.js';
	import { categoryOptions } from '#lib/categories.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';
	import { marginPct } from '#lib/purchasing.js';
	import { categorySpecs, specErrorKey, suggestSpecs } from '#lib/specs.js';
	import { formatCost, nativeSelect } from '#lib/stock.js';
	import {
		MAX_OPTIONS,
		SOLD_ON,
		emptyForm,
		fieldText,
		formFromProduct,
		syncVariants,
		toProductInput,
		type ProductForm,
		type StockTarget
	} from '#lib/products.js';
	import { may } from '#lib/session.svelte.js';

	interface Props {
		/** Absent on the create page. */
		product?: Product;
		onSaved: (product: Product, created: boolean) => void;
	}

	let { product, onSaved }: Props = $props();

	const queryClient = useQueryClient();
	const m = $derived(t());
	const mf = $derived(m.productForm);

	let form = $state<ProductForm>(emptyForm());
	let errors = $state<Record<string, string>>({});

	// Reload the form when a newer save of the product arrives (it carries the
	// ids of new variants). A stock adjustment only changes stock, so it is
	// merged into the rows without discarding unsaved edits.
	let loadedVersion = '';
	$effect(() => {
		const version = product ? `${product.id}@${product.updated_at}` : 'new';
		if (version !== loadedVersion) {
			loadedVersion = version;
			form = product ? formFromProduct(product) : emptyForm();
			errors = {};
			return;
		}
		const stock = new Map(product?.variants.map((v) => [v.id, v]) ?? []);
		for (const row of untrack(() => form.variants)) {
			const fresh = row.id ? stock.get(row.id) : undefined;
			if (fresh) {
				row.stockOnHand = fresh.stock_on_hand;
				row.stockReserved = fresh.stock_reserved;
			}
		}
	});

	const categoriesQ = createQuery(() => ({
		queryKey: ['categories', 'all'],
		queryFn: () => api.admin.categories.list({ limit: 100 })
	}));
	const categories = $derived(categoryOptions(categoriesQ.data?.list ?? []));

	// The category offers its rows; what was typed stays.
	const template = $derived(categorySpecs(categoriesQ.data?.list ?? [], form.categoryId));
	$effect(() => {
		const rows = template;
		const target = form;
		untrack(() => (target.specs = suggestSpecs(target.specs, rows)));
	});

	const hasOptions = $derived(form.options.some((o) => o.name.trim()));

	const unitsQ = createQuery(() => ({
		queryKey: ['inventory', 'units'],
		queryFn: () => api.admin.inventory.units()
	}));
	const units = $derived(unitsQ.data ?? []);
	const unitCode = (id: string) => units.find((u) => u.id === id)?.code ?? 'PCS';
	const unitInvalid = (i: number) =>
		Object.keys(errors).some((k) => k.startsWith(`variants[${i}].unit`));
	const storefrontQ = createQuery(() => ({
		queryKey: ['settings', 'storefront'],
		queryFn: () => api.admin.settings.storefront()
	}));
	const COST_METHODS: CostMethod[] = ['average', 'fifo'];

	let unitsOpen = $state(false);
	let unitsIndex = $state(0);
	function openUnits(i: number) {
		unitsIndex = i;
		unitsOpen = true;
	}

	function resync() {
		form.variants = syncVariants(form.options, form.variants, form.name);
	}

	function addOption() {
		form.options = [...form.options, { name: '', nameEn: '', values: '' }];
	}

	function removeOption(i: number) {
		form.options = form.options.filter((_, j) => j !== i);
		resync();
	}

	function removeVariant(i: number) {
		form.variants = form.variants.filter((_, j) => j !== i);
	}

	function variantLabel(options: Record<string, string>): string {
		return Object.values(options).join(' / ');
	}

	const rowLabel = (options: Record<string, string>) => variantLabel(options) || mf.variant;

	let stockOpen = $state(false);
	let stockTarget = $state<StockTarget | null>(null);

	let historyOpen = $state(false);

	function stockTargetOf(i: number): StockTarget | null {
		const v = form.variants[i];
		if (!v.id) return null;
		return {
			id: v.id,
			label: variantLabel(v.options),
			stockOnHand: v.stockOnHand ?? 0,
			stockReserved: v.stockReserved ?? 0,
			unitCode: unitCode(v.unitId),
			lotTracked: form.lotTracked
		};
	}

	function openStock(i: number) {
		stockTarget = stockTargetOf(i);
		stockOpen = !!stockTarget;
	}

	function openHistory(i: number) {
		stockTarget = stockTargetOf(i);
		historyOpen = !!stockTarget;
	}

	const save = createMutation(() => ({
		mutationFn: (input: ProductInput) =>
			product ? api.admin.products.update(product.id, input) : api.admin.products.create(input),
		onSuccess: (saved) => {
			queryClient.invalidateQueries({ queryKey: ['products'] });
			toast.success(product ? mf.updated : mf.added);
			onSaved(saved, !product);
		},
		onError: (e) => {
			errors = Object.fromEntries(
				Object.entries(serverFieldErrors(e)).map(([k, v]) => [
					specErrorKey(k, form.specs, 'product'),
					fieldText(k, v, m.fields)
				])
			);
			toast.error(errorMessage(e));
		}
	}));

	function submit(event: SubmitEvent) {
		event.preventDefault();
		errors = {};
		if (!form.categoryId) {
			errors = { category_id: fieldText('category_id', '', m.fields) };
			toast.error(mf.chooseCategoryToast);
			return;
		}
		if (form.soldOn !== 'website' && !Object.values(form.shopLinks).some((l) => l.trim())) {
			errors = { [`shop_links.${SHOPS[0].code}`]: m.shopLinks.needed };
			toast.error(m.shopLinks.needed);
			document.getElementById(`p-shop-${SHOPS[0].code}`)?.focus();
			return;
		}
		save.mutate(toProductInput(form));
	}

	const err = (key: string) => errors[key];
	const variantErr = (i: number, field: string) => errors[`variants[${i}].${field}`];
	/** A scanner ends with Enter: go to the next variant instead of saving the form. */
	function barcodeKey(e: KeyboardEvent, i: number) {
		if (e.key !== 'Enter') return;
		e.preventDefault();
		document.querySelector<HTMLInputElement>(`[data-barcode="${i + 1}"]`)?.focus();
	}
	const statuses: ProductStatus[] = ['draft', 'active', 'archived'];
</script>

<form onsubmit={submit} novalidate>
	<fieldset disabled={!may('product.manage')} class="min-w-0 space-y-4">
		<section class="rounded-xl border bg-card p-4 shadow-xs" aria-label={mf.info}>
			<div class="grid gap-x-4 gap-y-3 sm:grid-cols-2 lg:grid-cols-4">
				<div class="space-y-1.5 sm:col-span-2">
					<Label for="p-name">{m.common.name}</Label>
					<Input
						id="p-name"
						bind:value={form.name}
						maxlength={150}
						required
						aria-invalid={!!err('name')}
						aria-describedby={err('name') ? 'p-name-error' : undefined}
					/>
					{@render fieldError('p-name-error', 'name')}
				</div>
				<div class="space-y-1.5">
					<Label for="p-category">{m.products.category}</Label>
					<select
						id="p-category"
						bind:value={form.categoryId}
						aria-invalid={!!err('category_id')}
						aria-describedby={err('category_id') ? 'p-category-error' : undefined}
						class="{nativeSelect} w-full"
					>
						<option value="" disabled>{mf.chooseCategory}</option>
						{#each categories as c (c.id)}
							<option value={c.id}>{c.label}{c.isActive ? '' : mf.inactiveSuffix}</option>
						{/each}
					</select>
					{@render fieldError('p-category-error', 'category_id')}
				</div>
				<div class="space-y-1.5">
					<Label for="p-status">{mf.statusLegend}</Label>
					<select
						id="p-status"
						bind:value={form.status}
						aria-invalid={!!err('status')}
						aria-describedby="p-status-help"
						class="{nativeSelect} w-full"
					>
						{#each statuses as s (s)}<option value={s}>{m.products.status[s]}</option>{/each}
					</select>
					<p id="p-status-help" class="text-xs text-muted-foreground">
						{m.products.statusHelp[form.status]}
					</p>
					{@render fieldError('p-status-error', 'status')}
				</div>

				<div class="space-y-1.5">
					<Label for="p-slug">{m.common.slug}</Label>
					<Input
						id="p-slug"
						bind:value={form.slug}
						maxlength={160}
						class="font-mono"
						placeholder={m.common.slugAuto}
						aria-invalid={!!err('slug')}
						aria-describedby="p-slug-help{err('slug') ? ' p-slug-error' : ''}"
					/>
					<p id="p-slug-help" class="text-xs text-muted-foreground">{mf.slugHelp}</p>
					{@render fieldError('p-slug-error', 'slug')}
				</div>
				<div class="space-y-1.5">
					<Label for="p-cost-method">{mf.costMethod}</Label>
					<select
						id="p-cost-method"
						bind:value={form.costMethod}
						disabled={form.hasMovements}
						aria-invalid={!!err('cost_method')}
						aria-describedby="p-cost-help"
						class="{nativeSelect} w-full"
					>
						{#each COST_METHODS as c (c)}<option value={c}>{mf.costMethods[c]}</option>{/each}
					</select>
					<p id="p-cost-help" class="text-xs text-muted-foreground">
						{form.hasMovements ? mf.lockedNote : mf.costMethodHelp[form.costMethod]}
					</p>
					{@render fieldError('p-cost-error', 'cost_method')}
				</div>
				<div class="space-y-1.5">
					<Label for="min-stock">{mf.minStock}</Label>
					<Input
						id="min-stock"
						bind:value={form.minStock}
						inputmode="decimal"
						placeholder="5"
						class="text-right font-mono"
						aria-invalid={!!err('min_stock_qty')}
						aria-describedby="min-stock-help"
					/>
					<p
						id="min-stock-help"
						class="text-xs {err('min_stock_qty') ? 'text-destructive' : 'text-muted-foreground'}"
					>
						{err('min_stock_qty') ?? mf.minStockHelp}
					</p>
				</div>
				<div class="space-y-1.5">
					<Label for="p-lot">{mf.lotTracked}</Label>
					<div class="flex h-9 items-center">
						<Switch
							id="p-lot"
							bind:checked={form.lotTracked}
							disabled={form.hasMovements}
							aria-describedby="p-lot-help"
						/>
					</div>
					<p id="p-lot-help" class="text-xs text-muted-foreground">{mf.lotTrackedHelp}</p>
					{@render fieldError('p-lot-error', 'is_lot_tracked')}
				</div>

				<div class="space-y-1.5 sm:col-span-2 lg:col-span-4">
					<Label for="p-description">{mf.description}</Label>
					<Textarea
						id="p-description"
						bind:value={form.description}
						maxlength={5000}
						rows={4}
						aria-invalid={!!err('description')}
						aria-describedby="p-description-help"
					/>
					<p id="p-description-help" class="text-xs text-muted-foreground">
						{mf.descriptionHelp(form.description.length)}
					</p>
					{@render fieldError('p-description-error', 'description')}
				</div>
			</div>
		</section>

		<section class="space-y-4 rounded-xl border bg-card p-4 shadow-xs" aria-label={mf.images}>
			<div><h2 class="font-semibold">{mf.images}</h2></div>
			<ImageManager bind:images={form.images} />
		</section>

		<section class="space-y-4 rounded-xl border bg-card p-4 shadow-xs" aria-label={mf.optionsTitle}>
			<div>
				<h2 class="font-semibold">{mf.optionsTitle}</h2>
				<p class="text-sm text-muted-foreground">{mf.optionsText}</p>
			</div>
			{#each form.options as opt, i (i)}
				<div class="grid gap-2 sm:grid-cols-[10rem_1fr_auto] sm:items-start">
					<div class="space-y-1">
						<Label for="opt-name-{i}" class="sr-only">{mf.optionName(i + 1)}</Label>
						<Input
							id="opt-name-{i}"
							bind:value={opt.name}
							onchange={resync}
							maxlength={30}
							placeholder={mf.optionNamePlaceholder}
							aria-invalid={!!err(`option_names[${i}]`)}
						/>
					</div>
					<div class="space-y-1">
						<Label for="opt-values-{i}" class="sr-only">{mf.optionValues(i + 1)}</Label>
						<Input
							id="opt-values-{i}"
							bind:value={opt.values}
							onchange={resync}
							placeholder={mf.optionValuesPlaceholder}
							aria-describedby="opt-help"
						/>
					</div>
					<Button
						type="button"
						variant="ghost"
						size="icon-sm"
						class="text-destructive hover:text-destructive"
						onclick={() => removeOption(i)}
						aria-label={mf.removeOption(opt.name || String(i + 1))}
					>
						<Trash2Icon aria-hidden="true" />
					</Button>
					{#if err(`option_names[${i}]`)}
						<p class="text-xs text-destructive sm:col-span-3">{err(`option_names[${i}]`)}</p>
					{/if}
				</div>
			{/each}
			<div class="flex flex-wrap items-center gap-3">
				{#if form.options.length < MAX_OPTIONS}
					<Button type="button" variant="outline" size="sm" onclick={addOption}>
						<PlusIcon aria-hidden="true" />
						{mf.addOption}
					</Button>
				{/if}
				<p id="opt-help" class="text-xs text-muted-foreground">
					{mf.optionsHelp}
				</p>
			</div>
			{#if err('option_names')}<p class="text-xs text-destructive">
					{err('option_names')}
				</p>{/if}
			{#if err('variants')}<p class="text-xs text-destructive">{err('variants')}</p>{/if}

			<div class="relative overflow-x-auto rounded-lg border">
				<table class="w-full min-w-232 text-sm">
					<thead class="text-left text-sm text-muted-foreground">
						<tr>
							{#if hasOptions}<th class="px-1.5 py-2 font-medium">{mf.variant}</th>{/if}
							<th class="px-1.5 py-2 font-medium">{mf.sku}</th>
							<th class="px-1.5 py-2 font-medium">{mf.barcode}</th>
							<th class="px-1.5 py-2 font-medium">{mf.priceRp}</th>
							<th class="px-1.5 py-2 font-medium">{mf.compareAt}</th>
							<th class="px-1.5 py-2 font-medium">{mf.weightG}</th>
							<th class="px-1.5 py-2 font-medium">{mf.unit}</th>
							<th class="px-1.5 py-2 font-medium">{mf.stock}</th>
							<th class="px-1.5 py-2 font-medium">{m.common.active}</th>
							{#if hasOptions}<th class="w-10 px-1.5 py-2">
									<span class="sr-only">{m.common.delete}</span>
								</th>{/if}
						</tr>
					</thead>
					<tbody>
						{#each form.variants as v, i (v.id ?? JSON.stringify(v.options))}
							<tr class="border-t align-top">
								{#if hasOptions}
									<td class="px-1.5 py-2 font-medium whitespace-nowrap">
										{rowLabel(v.options)}
										{#if variantErr(i, 'options')}
											<p class="text-xs font-normal text-destructive">
												{variantErr(i, 'options')}
											</p>
										{/if}
									</td>
								{/if}
								<td class="px-1.5 py-2">
									<Input
										bind:value={v.sku}
										maxlength={64}
										class="min-w-28 font-mono text-xs"
										aria-label={mf.skuOf(rowLabel(v.options))}
										aria-invalid={!!variantErr(i, 'sku')}
									/>
									{#if variantErr(i, 'sku')}
										<p class="mt-1 text-xs text-destructive">{variantErr(i, 'sku')}</p>
									{/if}
								</td>
								<td class="px-1.5 py-2">
									<Input
										bind:value={v.barcode}
										inputmode="numeric"
										maxlength={14}
										placeholder="-"
										class="min-w-32 font-mono text-xs"
										data-barcode={i}
										aria-label={mf.barcodeOf(rowLabel(v.options))}
										aria-invalid={!!variantErr(i, 'barcode')}
										onkeydown={(e) => barcodeKey(e, i)}
									/>
									{#if variantErr(i, 'barcode')}
										<p class="mt-1 text-xs text-destructive">{variantErr(i, 'barcode')}</p>
									{/if}
								</td>
								<td class="px-1.5 py-2">
									<Input
										bind:value={v.price}
										inputmode="numeric"
										class="min-w-22 font-mono"
										aria-label={mf.priceOf(rowLabel(v.options))}
										aria-invalid={!!variantErr(i, 'price')}
									/>
									{#if variantErr(i, 'price')}
										<p class="mt-1 text-xs text-destructive">{variantErr(i, 'price')}</p>
									{/if}
									{#if v.lastCost}
										<p
											class={cn(
												'mt-1 text-xs whitespace-nowrap',
												(marginPct(v.price, v.lastCost) ?? 0) < 0
													? 'text-destructive'
													: 'text-muted-foreground'
											)}
										>
											{mf.lastCost(formatCost(v.lastCost, locale.current))}{marginPct(
												v.price,
												v.lastCost
											) !== null
												? ` · ${mf.margin(String(marginPct(v.price, v.lastCost)))}`
												: ''}
										</p>
									{/if}
								</td>
								<td class="px-1.5 py-2">
									<Input
										bind:value={v.compareAtPrice}
										inputmode="numeric"
										placeholder="-"
										class="min-w-22 font-mono"
										aria-label={mf.compareAtOf(rowLabel(v.options))}
										aria-invalid={!!variantErr(i, 'compare_at_price')}
									/>
									{#if variantErr(i, 'compare_at_price')}
										<p class="mt-1 text-xs text-destructive">
											{variantErr(i, 'compare_at_price')}
										</p>
									{/if}
								</td>
								<td class="px-1.5 py-2">
									<Input
										bind:value={v.weightGram}
										inputmode="numeric"
										class="w-16 font-mono"
										aria-label={mf.weightOf(rowLabel(v.options))}
										aria-invalid={!!variantErr(i, 'weight_gram')}
									/>
									{#if variantErr(i, 'weight_gram')}
										<p class="mt-1 text-xs text-destructive">{variantErr(i, 'weight_gram')}</p>
									{/if}
								</td>
								<td class="px-1.5 py-2">
									<Button
										type="button"
										variant="outline"
										class="font-mono {unitInvalid(i) ? 'border-destructive' : ''}"
										aria-label={mf.unitsOf(rowLabel(v.options))}
										onclick={() => openUnits(i)}
									>
										{unitCode(v.unitId)}
										{#if v.units.length}
											<span class="text-xs text-muted-foreground">
												{mf.moreUnits(v.units.length)}
											</span>
										{/if}
									</Button>
								</td>
								<td class="px-1.5 py-2 whitespace-nowrap">
									{#if v.id}
										<div class="flex items-center gap-2">
											<span class="font-mono">{v.stockOnHand ?? 0}</span>
											{#if v.stockReserved}
												<span class="text-xs text-muted-foreground">
													{mf.reserved(v.stockReserved)}
												</span>
											{/if}
											{#if may('product.manage') && may('stock.adjust')}
												<Button
													type="button"
													variant="outline"
													size="sm"
													class="h-9"
													onclick={() => openStock(i)}
												>
													{mf.adjust}
												</Button>
											{/if}
											{#if may('product.manage') && may('stock.view')}
												<Button
													type="button"
													variant="ghost"
													size="icon"
													class="size-9 text-muted-foreground"
													aria-label={m.stockHistory.open(rowLabel(v.options))}
													title={m.stockHistory.title}
													onclick={() => openHistory(i)}
												>
													<HistoryIcon aria-hidden="true" />
												</Button>
											{/if}
										</div>
									{:else}
										<div class="flex gap-2">
											<Input
												bind:value={v.initialStock}
												inputmode="numeric"
												class="w-20 font-mono"
												disabled={form.lotTracked}
												title={form.lotTracked ? mf.lotNoInitial : undefined}
												aria-label={mf.initialStockOf(rowLabel(v.options))}
												aria-invalid={!!variantErr(i, 'initial_stock')}
											/>
											<Input
												bind:value={v.initialCost}
												inputmode="numeric"
												placeholder={mf.initialCost}
												class="w-28 font-mono"
												disabled={form.lotTracked}
												aria-label={mf.initialCostOf(rowLabel(v.options))}
												aria-invalid={!!variantErr(i, 'initial_cost')}
											/>
										</div>
										{#if variantErr(i, 'initial_cost')}
											<p class="mt-1 text-xs text-destructive">{variantErr(i, 'initial_cost')}</p>
										{/if}
										{#if variantErr(i, 'initial_stock')}
											<p class="mt-1 text-xs text-destructive">
												{variantErr(i, 'initial_stock')}
											</p>
										{/if}
									{/if}
								</td>
								<td class="px-1.5 py-2">
									<Switch bind:checked={v.isActive} aria-label={mf.activeOf(rowLabel(v.options))} />
								</td>
								{#if hasOptions}
									<td class="px-1.5 py-2">
										<Button
											type="button"
											variant="ghost"
											size="icon-sm"
											class="text-destructive hover:text-destructive"
											disabled={form.variants.length === 1}
											onclick={() => removeVariant(i)}
											aria-label={mf.removeVariant(rowLabel(v.options))}
										>
											<Trash2Icon aria-hidden="true" />
										</Button>
									</td>
								{/if}
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
			{#if product}
				<p class="text-xs text-muted-foreground">
					{mf.savedStockNote}
				</p>
			{/if}
		</section>
		<section class="space-y-4 rounded-xl border bg-card p-4 shadow-xs" aria-label={m.specs.title}>
			<div>
				<h2 class="font-semibold">{m.specs.title}</h2>
				<p class="text-sm text-muted-foreground">{m.specs.text}</p>
			</div>
			<SpecEditor bind:rows={form.specs} {errors} />
		</section>
		<section
			class="space-y-4 rounded-xl border bg-card p-4 shadow-xs"
			aria-label={m.shopLinks.title}
		>
			<div>
				<h2 class="font-semibold">{m.shopLinks.title}</h2>
				<p class="text-sm text-muted-foreground">{m.shopLinks.text}</p>
			</div>
			<div class="grid gap-3 sm:grid-cols-3">
				{#each SOLD_ON as on (on)}
					<label
						class="flex cursor-pointer items-start gap-3 rounded-lg border p-3 hover:bg-muted/50 has-checked:border-primary has-checked:bg-primary/5 has-focus-visible:ring-2 has-focus-visible:ring-ring"
					>
						<input
							type="radio"
							name="sold-on"
							value={on}
							bind:group={form.soldOn}
							class="mt-0.5 size-4 shrink-0 accent-primary"
						/>
						<span class="min-w-0">
							<span class="block text-sm font-medium">{m.shopLinks.options[on].name}</span>
							<span class="block text-xs text-muted-foreground">
								{m.shopLinks.options[on].help}
							</span>
						</span>
					</label>
				{/each}
			</div>
			{#if form.soldOn === 'website'}
				{#if Object.keys(product?.shop_links ?? {}).length}
					<p class="rounded-lg bg-muted px-3 py-2 text-sm text-muted-foreground">
						{m.shopLinks.dropped}
					</p>
				{/if}
			{:else}
				{#if storefrontQ.data && !storefrontQ.data.show_shop_links}
					<p class="rounded-lg bg-muted px-3 py-2 text-sm text-muted-foreground">
						{m.shopLinks.hidden}
					</p>
				{/if}
				<div class="grid gap-4 {SHOPS.length > 1 ? 'sm:grid-cols-2' : ''}">
					{#each SHOPS as shop (shop.code)}
						<div class="space-y-1.5">
							<Label for="p-shop-{shop.code}">{m.shopLinks.link(shop.name)}</Label>
							<Input
								id="p-shop-{shop.code}"
								bind:value={form.shopLinks[shop.code]}
								inputmode="url"
								autocomplete="off"
								placeholder={shop.example}
								aria-invalid={!!err(`shop_links.${shop.code}`)}
								aria-describedby={err(`shop_links.${shop.code}`)
									? `p-shop-${shop.code}-error`
									: undefined}
							/>
							{#if err(`shop_links.${shop.code}`)}
								<p id="p-shop-{shop.code}-error" class="text-xs text-destructive">
									{err(`shop_links.${shop.code}`)}
								</p>
							{/if}
						</div>
					{/each}
				</div>
			{/if}
		</section>
		<section
			class="space-y-4 rounded-xl border bg-card p-4 shadow-xs"
			aria-label={m.common.english}
		>
			<div>
				<h2 class="font-semibold">{m.common.english}</h2>
				<p class="text-sm text-muted-foreground">{m.common.englishHelp}</p>
			</div>
			<div class="grid gap-4 sm:grid-cols-2">
				<div class="space-y-1.5">
					<Label for="p-name-en">{m.common.name}</Label>
					<Input
						id="p-name-en"
						lang="en"
						bind:value={form.en.name}
						maxlength={150}
						aria-invalid={!!err('translations.en.name')}
					/>
					{#if err('translations.en.name')}<p class="text-xs text-destructive">
							{err('translations.en.name')}
						</p>{/if}
				</div>
				<div class="space-y-1.5">
					<Label for="p-slug-en">{m.common.slug}</Label>
					<Input
						id="p-slug-en"
						lang="en"
						bind:value={form.en.slug}
						maxlength={160}
						class="font-mono"
						placeholder={m.common.slugAuto}
						aria-invalid={!!err('translations.en.slug')}
						aria-describedby="p-slug-en-help"
					/>
					<p id="p-slug-en-help" class="text-xs text-muted-foreground">{mf.slugHelpEn}</p>
					{#if err('translations.en.slug')}<p class="text-xs text-destructive">
							{err('translations.en.slug')}
						</p>{/if}
				</div>
			</div>
			<div class="space-y-1.5">
				<Label for="p-description-en">{mf.description}</Label>
				<Textarea
					id="p-description-en"
					lang="en"
					bind:value={form.en.description}
					maxlength={5000}
					rows={4}
					aria-invalid={!!err('translations.en.description')}
				/>
			</div>
			{#if form.options.some((o) => o.name.trim())}
				<fieldset class="space-y-2">
					<legend class="text-sm font-medium">{mf.optionNamesEn}</legend>
					{#each form.options as opt, i (i)}
						{#if opt.name.trim()}
							<div class="grid grid-cols-[8rem_1fr] items-center gap-2 sm:max-w-md">
								<span class="truncate text-sm text-muted-foreground">{opt.name}</span>
								<Input
									lang="en"
									bind:value={opt.nameEn}
									maxlength={30}
									placeholder={opt.name}
									aria-label={mf.optionNameEnOf(opt.name)}
									aria-invalid={!!err(`translations.en.option_names[${i}]`)}
								/>
							</div>
						{/if}
					{/each}
					{#if err('translations.en.option_names')}<p class="text-xs text-destructive">
							{err('translations.en.option_names')}
						</p>{/if}
				</fieldset>
			{/if}
		</section>

		{#if may('product.manage')}
			<div class="flex justify-end">
				<Button type="submit" class="max-sm:w-full" disabled={save.isPending}>
					{save.isPending ? m.common.saving : product ? mf.saveChanges : mf.saveProduct}
				</Button>
			</div>
		{/if}
	</fieldset>
</form>

{#snippet fieldError(id: string, key: string)}
	{#if err(key)}<p {id} class="text-xs text-destructive">{err(key)}</p>{/if}
{/snippet}

<StockAdjustDialog bind:open={stockOpen} variant={stockTarget} />
<StockHistoryDialog bind:open={historyOpen} variant={stockTarget} />
<VariantUnitsDialog
	bind:open={unitsOpen}
	row={form.variants[unitsIndex] ?? null}
	label={variantLabel(form.variants[unitsIndex]?.options ?? {}) || form.name || mf.variant}
	{units}
	locked={form.hasMovements && !!form.variants[unitsIndex]?.id}
	{errors}
	index={unitsIndex}
/>
