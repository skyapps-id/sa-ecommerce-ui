<script lang="ts">
	import { createQuery, useQueryClient } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import PencilIcon from '@lucide/svelte/icons/pencil';
	import type { Unit } from '@sa-ecommerce/api';
	import * as Dialog from '@sa-ecommerce/ui/components/ui/dialog/index.js';
	import * as Table from '@sa-ecommerce/ui/components/ui/table/index.js';
	import { Badge } from '@sa-ecommerce/ui/components/ui/badge/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { Label } from '@sa-ecommerce/ui/components/ui/label/index.js';
	import { Skeleton } from '@sa-ecommerce/ui/components/ui/skeleton/index.js';
	import { Switch } from '@sa-ecommerce/ui/components/ui/switch/index.js';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import { api, errorMessage, fieldErrors } from '@sa-ecommerce/ui/api.js';
	import { t } from '#lib/i18n/locale.svelte.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';
	import { may } from '#lib/session.svelte.js';

	const queryClient = useQueryClient();
	const m = $derived(t());
	const mu = $derived(m.units);
	const COLS = 3;

	const listQ = createQuery(() => ({
		queryKey: ['inventory', 'units'],
		queryFn: () => api.admin.inventory.units()
	}));

	let open = $state(false);
	let editing = $state<Unit | null>(null);
	let code = $state('');
	let name = $state('');
	let allowDecimal = $state(false);
	let active = $state(true);
	let errors = $state<Record<string, string>>({});
	let busy = $state(false);

	function edit(u: Unit | null) {
		editing = u;
		code = u?.code ?? '';
		name = u?.name ?? '';
		allowDecimal = u?.allow_decimal ?? false;
		active = u?.is_active ?? true;
		errors = {};
		open = true;
	}

	async function save(e: SubmitEvent) {
		e.preventDefault();
		busy = true;
		errors = {};
		try {
			const input = {
				code: code.trim().toUpperCase(),
				name: name.trim(),
				allow_decimal: allowDecimal,
				is_active: active
			};
			if (editing) await api.admin.inventory.updateUnit(editing.id, input);
			else await api.admin.inventory.createUnit(input);
			toast.success(mu.saved);
			void queryClient.invalidateQueries({ queryKey: ['inventory', 'units'] });
			open = false;
		} catch (err) {
			errors = fieldErrors(err);
			toast.error(errorMessage(err));
		} finally {
			busy = false;
		}
	}
</script>

<PageHeader title={mu.title} description={mu.description}>
	{#snippet actions()}
		{#if may('product.manage')}
			<Button onclick={() => edit(null)}><PlusIcon aria-hidden="true" />{mu.add}</Button>
		{/if}
	{/snippet}
</PageHeader>

<div class="overflow-hidden rounded-xl border bg-card shadow-xs">
	<Table.Root>
		<Table.Header>
			<Table.Row>
				<Table.Head>{mu.name}</Table.Head>
				<Table.Head>{m.stockDocs.statusLabel}</Table.Head>
				<Table.Head class="w-0"><span class="sr-only">{m.common.actions}</span></Table.Head>
			</Table.Row>
		</Table.Header>
		<Table.Body>
			{#if listQ.isPending}
				{#each { length: 4 }, i (i)}
					<Table.Row>
						<Table.Cell colspan={COLS}><Skeleton class="h-9 w-full" /></Table.Cell>
					</Table.Row>
				{/each}
			{:else if listQ.isError}
				<Table.Row>
					<Table.Cell colspan={COLS} class="py-10 text-center text-destructive">
						{errorMessage(listQ.error)}
					</Table.Cell>
				</Table.Row>
			{:else}
				{#each listQ.data ?? [] as u (u.id)}
					<Table.Row class={cn(!u.is_active && 'text-muted-foreground')}>
						<Table.Cell>
							<span class="font-mono font-medium">{u.code}</span>
							<span class="ml-2">{u.name}</span>
						</Table.Cell>
						<Table.Cell>
							<span class="flex flex-wrap gap-1">
								{#if u.is_system}<Badge variant="secondary">{mu.system}</Badge>{/if}
								{#if u.allow_decimal}<Badge variant="outline">{mu.allowDecimal}</Badge>{/if}
								{#if u.in_use}<Badge variant="outline">{mu.inUse}</Badge>{/if}
								{#if !u.is_active}<Badge variant="muted">{m.warehouses.inactive}</Badge>{/if}
							</span>
						</Table.Cell>
						<Table.Cell>
							{#if may('product.manage')}
								<Button
									variant="ghost"
									size="icon-sm"
									aria-label={mu.edit(u.code)}
									title={mu.edit(u.code)}
									onclick={() => edit(u)}
								>
									<PencilIcon aria-hidden="true" />
								</Button>
							{/if}
						</Table.Cell>
					</Table.Row>
				{/each}
			{/if}
		</Table.Body>
	</Table.Root>
</div>

<Dialog.Root bind:open>
	<Dialog.Content class="sm:max-w-md">
		<Dialog.Header>
			<Dialog.Title>{editing ? mu.editTitle : mu.newTitle}</Dialog.Title>
		</Dialog.Header>
		<form class="space-y-4" onsubmit={save}>
			<div class="grid grid-cols-[8rem_1fr] gap-3">
				<div class="space-y-1.5">
					<Label for="unit-code">{mu.code}</Label>
					<Input
						id="unit-code"
						bind:value={code}
						maxlength={10}
						required
						disabled={editing?.is_system}
						class="font-mono uppercase"
						aria-invalid={!!errors.code}
					/>
				</div>
				<div class="space-y-1.5">
					<Label for="unit-name">{mu.name}</Label>
					<Input
						id="unit-name"
						bind:value={name}
						maxlength={50}
						required
						aria-invalid={!!errors.name}
					/>
				</div>
			</div>
			{#if Object.keys(errors).length}
				<p class="text-sm text-destructive">{m.fields.fallback}</p>
			{/if}
			<label class="flex items-start justify-between gap-4">
				<span>
					<span class="text-sm font-medium">{mu.allowDecimal}</span>
					<span class="block text-xs text-muted-foreground">{mu.allowDecimalHint}</span>
				</span>
				<Switch bind:checked={allowDecimal} />
			</label>
			<label class="flex items-center justify-between gap-4">
				<span class="text-sm font-medium">{mu.active}</span>
				<Switch bind:checked={active} />
			</label>
			<Dialog.Footer>
				<Button type="button" variant="outline" onclick={() => (open = false)}>
					{m.common.cancel}
				</Button>
				<Button type="submit" disabled={busy}>{m.common.save}</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>
