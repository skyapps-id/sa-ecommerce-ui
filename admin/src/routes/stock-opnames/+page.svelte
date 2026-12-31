<script lang="ts">
	import { goto } from '$app/navigation';
	import { createQuery, useQueryClient } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import type { OpnameScope } from '@sa-ecommerce/api';
	import * as Dialog from '@sa-ecommerce/ui/components/ui/dialog/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { Label } from '@sa-ecommerce/ui/components/ui/label/index.js';
	import { Textarea } from '@sa-ecommerce/ui/components/ui/textarea/index.js';
	import DocList from '#lib/components/stock/DocList.svelte';
	import { api, errorMessage } from '@sa-ecommerce/ui/api.js';
	import { categoryOptions } from '#lib/categories.js';
	import { nativeSelect, todayJakarta } from '#lib/stock.js';
	import { useBranches } from '#lib/branches.svelte.js';
	import { t } from '#lib/i18n/locale.svelte.js';

	const queryClient = useQueryClient();
	const m = $derived(t());
	const mo = $derived(m.opnames);
	const SCOPES: OpnameScope[] = ['all', 'category', 'items'];

	let open = $state(false);
	let warehouseId = $state('');
	let scope = $state<OpnameScope>('all');
	let categoryId = $state('');
	let date = $state(todayJakarta());
	let notes = $state('');
	let busy = $state(false);

	const branches = useBranches();
	const warehousesQ = createQuery(() => ({
		queryKey: ['inventory', 'warehouses'],
		queryFn: () => api.admin.inventory.warehouses(),
		enabled: open
	}));
	const warehouses = $derived((warehousesQ.data ?? []).filter((w) => w.is_active));
	const categoriesQ = createQuery(() => ({
		queryKey: ['categories', 'all'],
		queryFn: () => api.admin.categories.list({ limit: 100 }),
		enabled: open && scope === 'category'
	}));
	const categories = $derived(categoryOptions(categoriesQ.data?.list ?? []));

	$effect(() => {
		if (open && !warehouseId && warehouses.length) {
			warehouseId = (warehouses.find((w) => w.is_online) ?? warehouses[0]).id;
		}
	});

	async function start(e: SubmitEvent) {
		e.preventDefault();
		busy = true;
		try {
			const o = await api.admin.stockDocs.opnames.create({
				warehouse_id: warehouseId,
				scope,
				category_id: scope === 'category' ? categoryId : undefined,
				business_date: date,
				notes: notes.trim()
			});
			void queryClient.invalidateQueries({ queryKey: ['inventory', 'opnames'] });
			toast.success(mo.started);
			open = false;
			await goto(`/stock-opnames/${o.id}`);
		} catch (err) {
			toast.error(errorMessage(err));
		} finally {
			busy = false;
		}
	}
</script>

<DocList
	kind="opnames"
	title={mo.title}
	description={mo.description}
	addLabel={mo.add}
	onadd={() => (open = true)}
/>

<Dialog.Root bind:open>
	<Dialog.Content class="sm:max-w-md">
		<Dialog.Header>
			<Dialog.Title>{mo.newTitle}</Dialog.Title>
			<Dialog.Description>{mo.systemHint}</Dialog.Description>
		</Dialog.Header>
		<form class="space-y-4" onsubmit={start}>
			<div class="space-y-1.5">
				<Label for="op-warehouse">{m.stockDocs.warehouse}</Label>
				<select id="op-warehouse" bind:value={warehouseId} class="{nativeSelect} w-full" required>
					{#each warehouses as w (w.id)}
						<option value={w.id}>
							{branches.place(w)}{w.is_online ? ` (${m.stock.online})` : ''}
						</option>
					{/each}
				</select>
			</div>
			<fieldset class="space-y-1.5">
				<legend class="text-sm font-medium">{mo.scope}</legend>
				<div class="grid gap-2 sm:grid-cols-3">
					{#each SCOPES as s (s)}
						<label
							class="flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-sm has-checked:border-primary has-checked:bg-primary/5"
						>
							<input
								type="radio"
								name="scope"
								value={s}
								bind:group={scope}
								class="accent-primary"
							/>
							{mo.scopes[s]}
						</label>
					{/each}
				</div>
			</fieldset>
			{#if scope === 'category'}
				<div class="space-y-1.5">
					<Label for="op-category">{mo.category}</Label>
					<select id="op-category" bind:value={categoryId} class="{nativeSelect} w-full" required>
						<option value="" disabled>{mo.pickCategory}</option>
						{#each categories as c (c.id)}<option value={c.id}>{c.label}</option>{/each}
					</select>
				</div>
			{/if}
			<div class="space-y-1.5">
				<Label for="op-date">{m.stockDocs.date}</Label>
				<Input id="op-date" type="date" bind:value={date} max={todayJakarta()} />
			</div>
			<div class="space-y-1.5">
				<Label for="op-notes">{m.stockDocs.notes}</Label>
				<Textarea
					id="op-notes"
					bind:value={notes}
					rows={2}
					maxlength={500}
					placeholder={m.stockDocs.notesPlaceholder}
				/>
			</div>
			<Dialog.Footer>
				<Button type="button" variant="outline" onclick={() => (open = false)}>
					{m.common.cancel}
				</Button>
				<Button type="submit" disabled={busy || !warehouseId}>{mo.start}</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>
