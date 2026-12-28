<script lang="ts">
	import { page } from '$app/state';
	import { PUBLIC_FRONT_URL } from '$app/env/public';
	import { goto } from '$app/navigation';
	import { createMutation, createQuery, useQueryClient } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import ArrowLeftIcon from '@lucide/svelte/icons/arrow-left';
	import ExternalLinkIcon from '@lucide/svelte/icons/external-link';
	import Trash2Icon from '@lucide/svelte/icons/trash-2';
	import * as AlertDialog from '#lib/components/ui/alert-dialog/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import ProductForm from '#lib/components/products/ProductForm.svelte';
	import { api, errorMessage } from '#lib/api.js';
	import { STATUS_LABEL } from '#lib/products.js';
	import { formatDateTime } from '#lib/format.js';

	const id = $derived(page.params.id ?? '');
	const queryClient = useQueryClient();

	const productQ = createQuery(() => ({
		queryKey: ['products', 'detail', id],
		queryFn: () => api.admin.products.get(id)
	}));
	const product = $derived(productQ.data);

	let deleteOpen = $state(false);

	const remove = createMutation(() => ({
		mutationFn: () => api.admin.products.remove(id),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ['products'] });
			toast.success('Produk dihapus.');
			goto('/products', { replace: true });
		},
		onError: (e) => {
			deleteOpen = false;
			toast.error(errorMessage(e));
		}
	}));
</script>

<Button href="/products" variant="ghost" size="sm" class="-ml-2 w-fit">
	<ArrowLeftIcon aria-hidden="true" />
	Produk
</Button>

{#if productQ.isPending}
	<Skeleton class="h-8 w-64" />
	<Skeleton class="h-96 w-full" />
{:else if productQ.isError}
	<div class="rounded-lg border py-10 text-center">
		<p class="text-destructive">{errorMessage(productQ.error)}</p>
		<Button variant="outline" size="sm" class="mt-3" href="/products">Kembali ke daftar</Button>
	</div>
{:else if product}
	<PageHeader
		title={product.name}
		description="{STATUS_LABEL[product.status]} · diubah {formatDateTime(product.updated_at)}"
	>
		{#snippet actions()}
			{#if product.status === 'active'}
				<Button
					variant="outline"
					href="{PUBLIC_FRONT_URL}/products/{product.slug}"
					target="_blank"
					rel="noopener"
				>
					<ExternalLinkIcon aria-hidden="true" />
					Lihat di toko
				</Button>
			{/if}
			<Button
				variant="outline"
				class="text-destructive hover:text-destructive"
				onclick={() => (deleteOpen = true)}
			>
				<Trash2Icon aria-hidden="true" />
				Hapus
			</Button>
		{/snippet}
	</PageHeader>

	<ProductForm
		{product}
		onSaved={(saved) => queryClient.setQueryData(['products', 'detail', id], saved)}
	/>

	<AlertDialog.Root bind:open={deleteOpen}>
		<AlertDialog.Content>
			<AlertDialog.Header>
				<AlertDialog.Title>Hapus produk "{product.name}"?</AlertDialog.Title>
				<AlertDialog.Description>
					Semua varian, stok, dan gambarnya ikut terhapus. Produk yang sudah pernah dipesan tidak
					bisa dihapus; ubah statusnya menjadi Diarsipkan.
				</AlertDialog.Description>
			</AlertDialog.Header>
			<AlertDialog.Footer>
				<AlertDialog.Cancel>Batal</AlertDialog.Cancel>
				<AlertDialog.Action
					variant="destructive"
					disabled={remove.isPending}
					onclick={() => remove.mutate()}
				>
					{remove.isPending ? 'Menghapus…' : 'Hapus'}
				</AlertDialog.Action>
			</AlertDialog.Footer>
		</AlertDialog.Content>
	</AlertDialog.Root>
{/if}
