<script lang="ts">
	import { untrack } from 'svelte';
	import { createMutation, createQuery, useQueryClient } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import Trash2Icon from '@lucide/svelte/icons/trash-2';
	import type { Product, ProductInput, ProductStatus } from '@sa-ecommerce/api';
	import * as Card from '#lib/components/ui/card/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import { Switch } from '#lib/components/ui/switch/index.js';
	import { Textarea } from '#lib/components/ui/textarea/index.js';
	import ImageManager from './ImageManager.svelte';
	import StockAdjustDialog from './StockAdjustDialog.svelte';
	import { api, errorMessage, fieldErrors as serverFieldErrors } from '#lib/api.js';
	import { categoryOptions } from '#lib/categories.js';
	import {
		MAX_OPTIONS,
		STATUS_LABEL,
		emptyForm,
		fieldText,
		formFromProduct,
		syncVariants,
		toProductInput,
		type ProductForm,
		type StockTarget
	} from '#lib/products.js';

	interface Props {
		/** Absent on the create page. */
		product?: Product;
		onSaved: (product: Product, created: boolean) => void;
	}

	let { product, onSaved }: Props = $props();

	const queryClient = useQueryClient();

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

	const hasOptions = $derived(form.options.some((o) => o.name.trim()));

	function resync() {
		form.variants = syncVariants(form.options, form.variants, form.name);
	}

	function addOption() {
		form.options = [...form.options, { name: '', values: '' }];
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

	const rowLabel = (options: Record<string, string>) => variantLabel(options) || 'Varian';

	let stockOpen = $state(false);
	let stockTarget = $state<StockTarget | null>(null);

	function openStock(i: number) {
		const v = form.variants[i];
		if (!v.id) return;
		stockTarget = {
			id: v.id,
			label: variantLabel(v.options),
			stockOnHand: v.stockOnHand ?? 0,
			stockReserved: v.stockReserved ?? 0
		};
		stockOpen = true;
	}

	const save = createMutation(() => ({
		mutationFn: (input: ProductInput) =>
			product ? api.admin.products.update(product.id, input) : api.admin.products.create(input),
		onSuccess: (saved) => {
			queryClient.invalidateQueries({ queryKey: ['products'] });
			toast.success(product ? 'Produk diperbarui.' : 'Produk ditambahkan.');
			onSaved(saved, !product);
		},
		onError: (e) => {
			errors = Object.fromEntries(
				Object.entries(serverFieldErrors(e)).map(([k, v]) => [k, fieldText(k, v)])
			);
			toast.error(errorMessage(e));
		}
	}));

	function submit(event: SubmitEvent) {
		event.preventDefault();
		errors = {};
		if (!form.categoryId) {
			errors = { category_id: fieldText('category_id', '') };
			toast.error('Pilih kategori produk.');
			return;
		}
		save.mutate(toProductInput(form));
	}

	const err = (key: string) => errors[key];
	const variantErr = (i: number, field: string) => errors[`variants[${i}].${field}`];
	const statuses: ProductStatus[] = ['draft', 'active', 'archived'];
</script>

<form onsubmit={submit} novalidate class="grid gap-4 lg:grid-cols-[1fr_18rem]">
	<div class="min-w-0 space-y-4">
		<Card.Root>
			<Card.Header>
				<Card.Title>Informasi produk</Card.Title>
			</Card.Header>
			<Card.Content class="space-y-4">
				<div class="space-y-1.5">
					<Label for="p-name">Nama</Label>
					<Input
						id="p-name"
						bind:value={form.name}
						maxlength={150}
						required
						aria-invalid={!!err('name')}
						aria-describedby={err('name') ? 'p-name-error' : undefined}
					/>
					{#if err('name')}<p id="p-name-error" class="text-xs text-destructive">
							{err('name')}
						</p>{/if}
				</div>

				<div class="grid gap-4 sm:grid-cols-2">
					<div class="space-y-1.5">
						<Label for="p-category">Kategori</Label>
						<select
							id="p-category"
							bind:value={form.categoryId}
							aria-invalid={!!err('category_id')}
							aria-describedby={err('category_id') ? 'p-category-error' : undefined}
							class="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
						>
							<option value="" disabled>Pilih kategori</option>
							{#each categories as c (c.id)}
								<option value={c.id}>{c.label}{c.isActive ? '' : ' (nonaktif)'}</option>
							{/each}
						</select>
						{#if err('category_id')}<p id="p-category-error" class="text-xs text-destructive">
								{err('category_id')}
							</p>{/if}
					</div>
					<div class="space-y-1.5">
						<Label for="p-slug">Slug</Label>
						<Input
							id="p-slug"
							bind:value={form.slug}
							maxlength={160}
							class="font-mono"
							placeholder="otomatis dari nama"
							aria-invalid={!!err('slug')}
							aria-describedby="p-slug-help{err('slug') ? ' p-slug-error' : ''}"
						/>
						<p id="p-slug-help" class="text-xs text-muted-foreground">URL: /products/slug</p>
						{#if err('slug')}<p id="p-slug-error" class="text-xs text-destructive">
								{err('slug')}
							</p>{/if}
					</div>
				</div>

				<div class="space-y-1.5">
					<Label for="p-description">Deskripsi</Label>
					<Textarea
						id="p-description"
						bind:value={form.description}
						maxlength={5000}
						rows={6}
						aria-invalid={!!err('description')}
						aria-describedby="p-description-help"
					/>
					<p id="p-description-help" class="text-xs text-muted-foreground">
						Teks biasa; baris baru tetap tampil di toko. {form.description.length}/5000
					</p>
				</div>
			</Card.Content>
		</Card.Root>

		<Card.Root>
			<Card.Header>
				<Card.Title>Gambar</Card.Title>
			</Card.Header>
			<Card.Content>
				<ImageManager bind:images={form.images} />
			</Card.Content>
		</Card.Root>

		<Card.Root>
			<Card.Header>
				<Card.Title>Opsi & varian</Card.Title>
				<Card.Description>
					Tambahkan opsi seperti Ukuran atau Warna. Setiap kombinasi menjadi satu varian dengan
					harga, berat, dan stok sendiri.
				</Card.Description>
			</Card.Header>
			<Card.Content class="space-y-4">
				{#each form.options as opt, i (i)}
					<div class="grid gap-2 sm:grid-cols-[10rem_1fr_auto] sm:items-start">
						<div class="space-y-1">
							<Label for="opt-name-{i}" class="sr-only">Nama opsi {i + 1}</Label>
							<Input
								id="opt-name-{i}"
								bind:value={opt.name}
								onchange={resync}
								maxlength={30}
								placeholder="Nama opsi, mis. Ukuran"
								aria-invalid={!!err(`option_names[${i}]`)}
							/>
						</div>
						<div class="space-y-1">
							<Label for="opt-values-{i}" class="sr-only">Nilai opsi {i + 1}</Label>
							<Input
								id="opt-values-{i}"
								bind:value={opt.values}
								onchange={resync}
								placeholder="Pisahkan dengan koma, mis. S, M, L"
								aria-describedby="opt-help"
							/>
						</div>
						<Button
							type="button"
							variant="ghost"
							size="icon-sm"
							class="text-destructive hover:text-destructive"
							onclick={() => removeOption(i)}
							aria-label="Hapus opsi {opt.name || i + 1}"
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
							Tambah opsi
						</Button>
					{/if}
					<p id="opt-help" class="text-xs text-muted-foreground">
						Varian diperbarui saat Anda selesai mengetik (keluar dari kolom).
					</p>
				</div>
				{#if err('option_names')}<p class="text-xs text-destructive">
						{err('option_names')}
					</p>{/if}
				{#if err('variants')}<p class="text-xs text-destructive">{err('variants')}</p>{/if}

				<div class="overflow-x-auto rounded-lg border">
					<table class="w-full min-w-[52rem] text-sm">
						<thead class="bg-muted/50 text-left text-xs text-muted-foreground">
							<tr>
								{#if hasOptions}<th class="px-3 py-2 font-medium">Varian</th>{/if}
								<th class="px-3 py-2 font-medium">SKU</th>
								<th class="px-3 py-2 font-medium">Harga (Rp)</th>
								<th class="px-3 py-2 font-medium">Harga coret</th>
								<th class="px-3 py-2 font-medium">Berat (g)</th>
								<th class="px-3 py-2 font-medium">Stok</th>
								<th class="px-3 py-2 font-medium">Aktif</th>
								{#if hasOptions}<th class="w-10 px-3 py-2">
										<span class="sr-only">Hapus</span>
									</th>{/if}
							</tr>
						</thead>
						<tbody>
							{#each form.variants as v, i (v.id ?? JSON.stringify(v.options))}
								<tr class="border-t align-top">
									{#if hasOptions}
										<td class="px-3 py-2 font-medium whitespace-nowrap">
											{rowLabel(v.options)}
											{#if variantErr(i, 'options')}
												<p class="text-xs font-normal text-destructive">
													{variantErr(i, 'options')}
												</p>
											{/if}
										</td>
									{/if}
									<td class="px-3 py-2">
										<Input
											bind:value={v.sku}
											maxlength={64}
											class="h-8 min-w-32 font-mono text-xs"
											aria-label="SKU {rowLabel(v.options)}"
											aria-invalid={!!variantErr(i, 'sku')}
										/>
										{#if variantErr(i, 'sku')}
											<p class="mt-1 text-xs text-destructive">{variantErr(i, 'sku')}</p>
										{/if}
									</td>
									<td class="px-3 py-2">
										<Input
											bind:value={v.price}
											inputmode="numeric"
											class="h-8 min-w-28 font-mono"
											aria-label="Harga {rowLabel(v.options)}"
											aria-invalid={!!variantErr(i, 'price')}
										/>
										{#if variantErr(i, 'price')}
											<p class="mt-1 text-xs text-destructive">{variantErr(i, 'price')}</p>
										{/if}
									</td>
									<td class="px-3 py-2">
										<Input
											bind:value={v.compareAtPrice}
											inputmode="numeric"
											placeholder="-"
											class="h-8 min-w-28 font-mono"
											aria-label="Harga coret {rowLabel(v.options)}"
											aria-invalid={!!variantErr(i, 'compare_at_price')}
										/>
										{#if variantErr(i, 'compare_at_price')}
											<p class="mt-1 text-xs text-destructive">
												{variantErr(i, 'compare_at_price')}
											</p>
										{/if}
									</td>
									<td class="px-3 py-2">
										<Input
											bind:value={v.weightGram}
											inputmode="numeric"
											class="h-8 w-24 font-mono"
											aria-label="Berat {rowLabel(v.options)} dalam gram"
											aria-invalid={!!variantErr(i, 'weight_gram')}
										/>
										{#if variantErr(i, 'weight_gram')}
											<p class="mt-1 text-xs text-destructive">{variantErr(i, 'weight_gram')}</p>
										{/if}
									</td>
									<td class="px-3 py-2 whitespace-nowrap">
										{#if v.id}
											<div class="flex items-center gap-2">
												<span class="font-mono">{v.stockOnHand ?? 0}</span>
												{#if v.stockReserved}
													<span class="text-xs text-muted-foreground">
														({v.stockReserved} dipesan)
													</span>
												{/if}
												<Button
													type="button"
													variant="outline"
													size="sm"
													class="h-8"
													onclick={() => openStock(i)}
												>
													Atur
												</Button>
											</div>
										{:else}
											<Input
												bind:value={v.initialStock}
												inputmode="numeric"
												class="h-8 w-24 font-mono"
												aria-label="Stok awal {rowLabel(v.options)}"
												aria-invalid={!!variantErr(i, 'initial_stock')}
											/>
											{#if variantErr(i, 'initial_stock')}
												<p class="mt-1 text-xs text-destructive">
													{variantErr(i, 'initial_stock')}
												</p>
											{/if}
										{/if}
									</td>
									<td class="px-3 py-2">
										<Switch
											bind:checked={v.isActive}
											aria-label="Varian {rowLabel(v.options)} aktif"
										/>
									</td>
									{#if hasOptions}
										<td class="px-3 py-2">
											<Button
												type="button"
												variant="ghost"
												size="icon-sm"
												class="text-destructive hover:text-destructive"
												disabled={form.variants.length === 1}
												onclick={() => removeVariant(i)}
												aria-label="Hapus varian {rowLabel(v.options)}"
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
						Stok varian yang sudah tersimpan diubah lewat tombol Atur agar tercatat di riwayat stok.
						Varian yang dihapus dari daftar akan dihapus saat disimpan.
					</p>
				{/if}
			</Card.Content>
		</Card.Root>
	</div>

	<div class="space-y-4 lg:sticky lg:top-4 lg:self-start">
		<Card.Root>
			<Card.Header>
				<Card.Title>Status</Card.Title>
			</Card.Header>
			<Card.Content class="space-y-3">
				<fieldset class="space-y-2">
					<legend class="sr-only">Status produk</legend>
					{#each statuses as s (s)}
						<label
							class="flex cursor-pointer items-start gap-2 rounded-md border p-2.5 has-checked:border-primary"
						>
							<input type="radio" bind:group={form.status} value={s} class="mt-1 accent-primary" />
							<span>
								<span class="font-medium">{STATUS_LABEL[s]}</span>
								<span class="block text-xs text-muted-foreground">
									{s === 'draft'
										? 'Belum tampil di toko.'
										: s === 'active'
											? 'Tampil dan bisa dibeli.'
											: 'Disembunyikan, histori tetap ada.'}
								</span>
							</span>
						</label>
					{/each}
				</fieldset>
				{#if err('status')}<p class="text-xs text-destructive">{err('status')}</p>{/if}
				<Button type="submit" class="w-full" disabled={save.isPending}>
					{save.isPending ? 'Menyimpan…' : product ? 'Simpan perubahan' : 'Simpan produk'}
				</Button>
			</Card.Content>
		</Card.Root>
	</div>
</form>

<StockAdjustDialog bind:open={stockOpen} variant={stockTarget} />
