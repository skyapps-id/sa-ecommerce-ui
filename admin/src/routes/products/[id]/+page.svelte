<script lang="ts">
	import { page } from '$app/state';
	import { PUBLIC_FRONT_URL } from '$app/env/public';
	import { goto } from '$app/navigation';
	import { createMutation, createQuery, useQueryClient } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import ExternalLinkIcon from '@lucide/svelte/icons/external-link';
	import Trash2Icon from '@lucide/svelte/icons/trash-2';
	import * as AlertDialog from '@sa-ecommerce/ui/components/ui/alert-dialog/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Skeleton } from '@sa-ecommerce/ui/components/ui/skeleton/index.js';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import ProductForm from '#lib/components/products/ProductForm.svelte';
	import { api, errorMessage } from '@sa-ecommerce/ui/api.js';
	import { formatDateTime } from '@sa-ecommerce/ui/format.js';
	import { storeProductPath } from '#lib/store-url.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import { may } from '#lib/session.svelte.js';

	const m = $derived(t());
	const mp = $derived(m.products);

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
			toast.success(mp.deleted);
			goto('/products', { replace: true });
		},
		onError: (e) => {
			deleteOpen = false;
			toast.error(errorMessage(e));
		}
	}));
</script>

{#if productQ.isPending}
	<Skeleton class="h-8 w-64" />
	<Skeleton class="h-96 w-full" />
{:else if productQ.isError}
	<div class="rounded-lg border py-10 text-center">
		<p class="text-destructive">{errorMessage(productQ.error)}</p>
		<Button variant="outline" size="sm" class="mt-3" href="/products">{mp.backToList}</Button>
	</div>
{:else if product}
	<PageHeader
		back={{ href: '/products', label: mp.title }}
		title={product.name}
		description={mp.subtitle(
			mp.status[product.status],
			formatDateTime(product.updated_at, locale.current)
		)}
	>
		{#snippet actions()}
			{#if product.status === 'active'}
				<Button
					variant="outline"
					href="{PUBLIC_FRONT_URL}{storeProductPath(product, locale.current)}"
					target="_blank"
					rel="noopener"
				>
					<ExternalLinkIcon aria-hidden="true" />
					{mp.viewInStore}
				</Button>
			{/if}
			{#if may('product.manage')}
				<Button
					variant="outline"
					class="text-destructive hover:text-destructive"
					onclick={() => (deleteOpen = true)}
				>
					<Trash2Icon aria-hidden="true" />
					{m.common.delete}
				</Button>
			{/if}
		{/snippet}
	</PageHeader>

	<ProductForm
		{product}
		onSaved={(saved) => queryClient.setQueryData(['products', 'detail', id], saved)}
	/>

	<AlertDialog.Root bind:open={deleteOpen}>
		<AlertDialog.Content>
			<AlertDialog.Header>
				<AlertDialog.Title>{mp.deleteTitle(product.name)}</AlertDialog.Title>
				<AlertDialog.Description>{mp.deleteText}</AlertDialog.Description>
			</AlertDialog.Header>
			<AlertDialog.Footer>
				<AlertDialog.Cancel>{m.common.cancel}</AlertDialog.Cancel>
				<AlertDialog.Action
					variant="destructive"
					disabled={remove.isPending}
					onclick={() => remove.mutate()}
				>
					{remove.isPending ? m.common.deleting : m.common.delete}
				</AlertDialog.Action>
			</AlertDialog.Footer>
		</AlertDialog.Content>
	</AlertDialog.Root>
{/if}
