<script lang="ts">
	import {
		createMutation,
		createQuery,
		keepPreviousData,
		useQueryClient
	} from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import PencilIcon from '@lucide/svelte/icons/pencil';
	import Trash2Icon from '@lucide/svelte/icons/trash-2';
	import SearchIcon from '@lucide/svelte/icons/search';
	import ChevronLeftIcon from '@lucide/svelte/icons/chevron-left';
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import type { Category } from '@sa-ecommerce/api';
	import * as Table from '#lib/components/ui/table/index.js';
	import * as AlertDialog from '#lib/components/ui/alert-dialog/index.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import CategoryFormDialog from '#lib/components/categories/CategoryFormDialog.svelte';
	import { api, errorMessage } from '#lib/api.js';
	import { formatDateTime } from '#lib/format.js';

	const LIMIT = 20;
	const queryClient = useQueryClient();

	let searchInput = $state('');
	let search = $state('');
	let page = $state(1);

	// Debounce typing so every keystroke does not hit the API.
	$effect(() => {
		const value = searchInput.trim();
		const t = setTimeout(() => {
			if (value !== search) {
				search = value;
				page = 1;
			}
		}, 300);
		return () => clearTimeout(t);
	});

	const listQ = createQuery(() => ({
		queryKey: ['categories', 'list', { search, page }],
		queryFn: () => api.admin.categories.list({ search, page, limit: LIMIT }),
		placeholderData: keepPreviousData
	}));
	const rows = $derived(listQ.data?.list ?? []);
	const hasMore = $derived(listQ.data?.pagination.has_more ?? false);

	// Names of parents on this page, to show "Induk" without another request.
	const nameById = $derived(new Map(rows.map((c) => [c.id, c.name])));

	let formOpen = $state(false);
	let editing = $state<Category | null>(null);
	let deleting = $state<Category | null>(null);

	function openCreate() {
		editing = null;
		formOpen = true;
	}

	function openEdit(c: Category) {
		editing = c;
		formOpen = true;
	}

	const remove = createMutation(() => ({
		mutationFn: (id: string) => api.admin.categories.remove(id),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ['categories'] });
			toast.success('Kategori dihapus.');
			deleting = null;
		},
		onError: (e) => toast.error(errorMessage(e))
	}));
</script>

<PageHeader title="Kategori" description="Kelompokkan produk agar mudah ditemukan pembeli.">
	{#snippet actions()}
		<Button onclick={openCreate}>
			<PlusIcon aria-hidden="true" />
			Tambah kategori
		</Button>
	{/snippet}
</PageHeader>

<div class="relative max-w-sm">
	<label for="category-search" class="sr-only">Cari kategori</label>
	<SearchIcon
		class="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
		aria-hidden="true"
	/>
	<Input
		id="category-search"
		type="search"
		bind:value={searchInput}
		placeholder="Cari nama kategori"
		class="pl-8"
	/>
</div>

<div class="rounded-lg border">
	<Table.Root>
		<Table.Header>
			<Table.Row>
				<Table.Head>Nama</Table.Head>
				<Table.Head>Slug</Table.Head>
				<Table.Head>Induk</Table.Head>
				<Table.Head class="text-right">Urutan</Table.Head>
				<Table.Head>Status</Table.Head>
				<Table.Head>Diubah</Table.Head>
				<Table.Head class="w-24"><span class="sr-only">Aksi</span></Table.Head>
			</Table.Row>
		</Table.Header>
		<Table.Body>
			{#if listQ.isPending}
				{#each { length: 5 }, i (i)}
					<Table.Row>
						<Table.Cell colspan={7}><Skeleton class="h-5 w-full" /></Table.Cell>
					</Table.Row>
				{/each}
			{:else if listQ.isError}
				<Table.Row>
					<Table.Cell colspan={7} class="py-10 text-center">
						<p class="text-destructive">{errorMessage(listQ.error)}</p>
						<Button variant="outline" size="sm" class="mt-3" onclick={() => listQ.refetch()}>
							Coba lagi
						</Button>
					</Table.Cell>
				</Table.Row>
			{:else if rows.length === 0}
				<Table.Row>
					<Table.Cell colspan={7} class="py-10 text-center text-muted-foreground">
						{search ? `Tidak ada kategori dengan nama "${search}".` : 'Belum ada kategori.'}
					</Table.Cell>
				</Table.Row>
			{:else}
				{#each rows as c (c.id)}
					<Table.Row>
						<Table.Cell class="font-medium">{c.name}</Table.Cell>
						<Table.Cell class="font-mono text-xs text-muted-foreground">{c.slug}</Table.Cell>
						<Table.Cell class="text-muted-foreground">
							{c.parent_id ? (nameById.get(c.parent_id) ?? 'Kategori lain') : '-'}
						</Table.Cell>
						<Table.Cell class="text-right font-mono">{c.sort_order}</Table.Cell>
						<Table.Cell>
							{#if c.is_active}
								<Badge class="bg-success text-success-foreground">Aktif</Badge>
							{:else}
								<Badge variant="secondary">Nonaktif</Badge>
							{/if}
						</Table.Cell>
						<Table.Cell class="text-muted-foreground">{formatDateTime(c.updated_at)}</Table.Cell>
						<Table.Cell>
							<div class="flex justify-end gap-1">
								<Button
									variant="ghost"
									size="icon-sm"
									onclick={() => openEdit(c)}
									aria-label="Ubah {c.name}"
								>
									<PencilIcon aria-hidden="true" />
								</Button>
								<Button
									variant="ghost"
									size="icon-sm"
									class="text-destructive hover:text-destructive"
									onclick={() => (deleting = c)}
									aria-label="Hapus {c.name}"
								>
									<Trash2Icon aria-hidden="true" />
								</Button>
							</div>
						</Table.Cell>
					</Table.Row>
				{/each}
			{/if}
		</Table.Body>
	</Table.Root>
</div>

<nav aria-label="Halaman" class="flex items-center justify-end gap-2">
	<span class="text-muted-foreground">Halaman {page}</span>
	<Button
		variant="outline"
		size="icon-sm"
		disabled={page === 1}
		onclick={() => (page -= 1)}
		aria-label="Halaman sebelumnya"
	>
		<ChevronLeftIcon aria-hidden="true" />
	</Button>
	<Button
		variant="outline"
		size="icon-sm"
		disabled={!hasMore}
		onclick={() => (page += 1)}
		aria-label="Halaman berikutnya"
	>
		<ChevronRightIcon aria-hidden="true" />
	</Button>
</nav>

<CategoryFormDialog bind:open={formOpen} category={editing} />

<AlertDialog.Root open={deleting !== null} onOpenChange={(o) => !o && (deleting = null)}>
	<AlertDialog.Content>
		<AlertDialog.Header>
			<AlertDialog.Title>Hapus kategori "{deleting?.name}"?</AlertDialog.Title>
			<AlertDialog.Description>
				Tindakan ini tidak bisa dibatalkan. Kategori yang masih punya sub-kategori tidak bisa
				dihapus.
			</AlertDialog.Description>
		</AlertDialog.Header>
		<AlertDialog.Footer>
			<AlertDialog.Cancel>Batal</AlertDialog.Cancel>
			<AlertDialog.Action
				variant="destructive"
				disabled={remove.isPending}
				onclick={() => deleting && remove.mutate(deleting.id)}
			>
				{remove.isPending ? 'Menghapus…' : 'Hapus'}
			</AlertDialog.Action>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>
