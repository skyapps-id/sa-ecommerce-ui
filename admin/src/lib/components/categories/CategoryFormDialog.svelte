<script lang="ts">
	import { createMutation, createQuery, useQueryClient } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import type { Category, CategoryInput } from '@sa-ecommerce/api';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import { Switch } from '#lib/components/ui/switch/index.js';
	import { api, ApiError, errorMessage } from '#lib/api.js';

	interface Props {
		open: boolean;
		/** null creates a new category. */
		category: Category | null;
	}

	let { open = $bindable(), category }: Props = $props();

	const queryClient = useQueryClient();

	let name = $state('');
	let slug = $state('');
	let parentId = $state('');
	let sortOrder = $state(0);
	let isActive = $state(true);
	let fieldErrors = $state<Record<string, string>>({});

	// Reset the form each time the dialog opens.
	$effect(() => {
		if (!open) return;
		name = category?.name ?? '';
		slug = category?.slug ?? '';
		parentId = category?.parent_id ?? '';
		sortOrder = category?.sort_order ?? 0;
		isActive = category?.is_active ?? true;
		fieldErrors = {};
	});

	// Parent choices: top-level categories, minus the one being edited.
	const parentsQ = createQuery(() => ({
		queryKey: ['categories', 'parents'],
		queryFn: () => api.admin.categories.list({ top_level: true, limit: 100 }),
		enabled: open
	}));
	const parents = $derived((parentsQ.data?.list ?? []).filter((c) => c.id !== category?.id));

	const FIELD_TEXT: Record<string, string> = {
		taken: 'Sudah dipakai kategori lain.',
		"validation failed on 'required'": 'Wajib diisi.'
	};

	const save = createMutation(() => ({
		mutationFn: (input: CategoryInput) =>
			category
				? api.admin.categories.update(category.id, input)
				: api.admin.categories.create(input),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ['categories'] });
			toast.success(category ? 'Kategori diperbarui.' : 'Kategori ditambahkan.');
			open = false;
		},
		onError: (e) => {
			if (e instanceof ApiError && e.details) {
				fieldErrors = Object.fromEntries(
					Object.entries(e.details).map(([k, v]) => [k, FIELD_TEXT[v] ?? v])
				);
			}
			toast.error(errorMessage(e));
		}
	}));

	function submit(event: SubmitEvent) {
		event.preventDefault();
		fieldErrors = {};
		save.mutate({
			name: name.trim(),
			slug: slug.trim() || undefined,
			parent_id: parentId || undefined,
			sort_order: Number(sortOrder) || 0,
			is_active: isActive
		});
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="sm:max-w-md">
		<form onsubmit={submit} class="space-y-4" novalidate>
			<Dialog.Header>
				<Dialog.Title>{category ? 'Ubah kategori' : 'Tambah kategori'}</Dialog.Title>
				<Dialog.Description>Kategori tampil di menu dan halaman toko.</Dialog.Description>
			</Dialog.Header>

			<div class="space-y-1.5">
				<Label for="cat-name">Nama</Label>
				<Input
					id="cat-name"
					bind:value={name}
					required
					maxlength={100}
					aria-invalid={!!fieldErrors.name}
					aria-describedby={fieldErrors.name ? 'cat-name-error' : undefined}
				/>
				{#if fieldErrors.name}
					<p id="cat-name-error" class="text-xs text-destructive">{fieldErrors.name}</p>
				{/if}
			</div>

			<div class="space-y-1.5">
				<Label for="cat-slug">Slug</Label>
				<Input
					id="cat-slug"
					bind:value={slug}
					maxlength={120}
					class="font-mono"
					placeholder="otomatis dari nama"
					aria-invalid={!!fieldErrors.slug}
					aria-describedby="cat-slug-help{fieldErrors.slug ? ' cat-slug-error' : ''}"
				/>
				<p id="cat-slug-help" class="text-xs text-muted-foreground">
					Dipakai di URL toko, misalnya /categories/baju-pria.
				</p>
				{#if fieldErrors.slug}
					<p id="cat-slug-error" class="text-xs text-destructive">{fieldErrors.slug}</p>
				{/if}
			</div>

			<div class="grid grid-cols-[1fr_7rem] gap-3">
				<div class="space-y-1.5">
					<Label for="cat-parent">Induk</Label>
					<select
						id="cat-parent"
						bind:value={parentId}
						aria-invalid={!!fieldErrors.parent_id}
						class="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
					>
						<option value="">Tanpa induk (utama)</option>
						{#each parents as p (p.id)}
							<option value={p.id}>{p.name}</option>
						{/each}
					</select>
					{#if fieldErrors.parent_id}
						<p class="text-xs text-destructive">{fieldErrors.parent_id}</p>
					{/if}
				</div>
				<div class="space-y-1.5">
					<Label for="cat-sort">Urutan</Label>
					<Input id="cat-sort" type="number" bind:value={sortOrder} class="font-mono" />
				</div>
			</div>

			<div class="flex items-center justify-between rounded-md border p-3">
				<div>
					<Label for="cat-active">Aktif</Label>
					<p class="text-xs text-muted-foreground">Kategori nonaktif disembunyikan dari toko.</p>
				</div>
				<Switch id="cat-active" bind:checked={isActive} />
			</div>

			<Dialog.Footer>
				<Button type="button" variant="outline" onclick={() => (open = false)}>Batal</Button>
				<Button type="submit" disabled={save.isPending}>
					{save.isPending ? 'Menyimpan…' : 'Simpan'}
				</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>
