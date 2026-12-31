<script lang="ts">
	import { createQuery, useQueryClient } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import PencilIcon from '@lucide/svelte/icons/pencil';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import type { ExpenseCategory } from '@sa-ecommerce/api';
	import * as Dialog from '@sa-ecommerce/ui/components/ui/dialog/index.js';
	import * as Table from '@sa-ecommerce/ui/components/ui/table/index.js';
	import { Badge } from '@sa-ecommerce/ui/components/ui/badge/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { Label } from '@sa-ecommerce/ui/components/ui/label/index.js';
	import { Switch } from '@sa-ecommerce/ui/components/ui/switch/index.js';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import TableState from '#lib/components/layout/TableState.svelte';
	import { api, errorMessage, fieldErrors } from '@sa-ecommerce/ui/api.js';
	import { t } from '#lib/i18n/locale.svelte.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';
	import { forCompany, may } from '#lib/session.svelte.js';

	const queryClient = useQueryClient();
	const m = $derived(t());
	const mc = $derived(m.finance.categories);

	const listQ = createQuery(() => ({
		queryKey: ['finance', 'categories'],
		queryFn: () => api.admin.finance.categories.list()
	}));
	const rows = $derived(listQ.data ?? []);

	let open = $state(false);
	let editing = $state<ExpenseCategory | null>(null);
	let name = $state('');
	let active = $state(true);
	let errors = $state<Record<string, string>>({});
	let busy = $state(false);

	function edit(c: ExpenseCategory | null) {
		editing = c;
		name = c?.name ?? '';
		active = c?.is_active ?? true;
		errors = {};
		open = true;
	}

	async function save(e: SubmitEvent) {
		e.preventDefault();
		busy = true;
		errors = {};
		try {
			const input = { name: name.trim(), is_active: active };
			if (editing) await api.admin.finance.categories.update(editing.id, input);
			else await api.admin.finance.categories.create(input);
			toast.success(m.finance.saved);
			void queryClient.invalidateQueries({ queryKey: ['finance'] });
			open = false;
		} catch (err) {
			errors = fieldErrors(err);
			toast.error(errorMessage(err));
		} finally {
			busy = false;
		}
	}
</script>

<PageHeader title={mc.title} description={mc.description}>
	{#snippet actions()}
		{#if may('cash.account') && forCompany()}
			<Button onclick={() => edit(null)}><PlusIcon aria-hidden="true" />{mc.add}</Button>
		{/if}
	{/snippet}
</PageHeader>

<div class="overflow-hidden rounded-xl border bg-card shadow-xs">
	<Table.Root>
		<Table.Header>
			<Table.Row>
				<Table.Head>{m.common.name}</Table.Head>
				<Table.Head>{m.common.status}</Table.Head>
				<Table.Head class="w-0"><span class="sr-only">{m.common.actions}</span></Table.Head>
			</Table.Row>
		</Table.Header>
		<Table.Body>
			{#if rows.length === 0}
				<TableState cols={3} pending={listQ.isPending} error={listQ.error} empty="-" />
			{/if}
			{#each rows as c (c.id)}
				<Table.Row class={cn(!c.is_active && 'text-muted-foreground')}>
					<Table.Cell class="font-medium whitespace-normal">{c.name}</Table.Cell>
					<Table.Cell>
						<span class="flex flex-wrap gap-1">
							{#if c.is_system}<Badge variant="secondary">{mc.builtIn}</Badge>{/if}
							{#if !c.is_active}<Badge variant="muted">{m.common.inactive}</Badge>{/if}
						</span>
					</Table.Cell>
					<Table.Cell>
						{#if may('cash.account') && forCompany()}
							<Button
								variant="ghost"
								size="icon-sm"
								aria-label="{mc.editTitle}: {c.name}"
								title={mc.editTitle}
								onclick={() => edit(c)}
							>
								<PencilIcon aria-hidden="true" />
							</Button>
						{/if}
					</Table.Cell>
				</Table.Row>
			{/each}
		</Table.Body>
	</Table.Root>
</div>

<Dialog.Root bind:open>
	<Dialog.Content class="sm:max-w-md">
		<Dialog.Header>
			<Dialog.Title>{editing ? mc.editTitle : mc.newTitle}</Dialog.Title>
		</Dialog.Header>
		<form class="space-y-4" onsubmit={save}>
			<div class="space-y-1.5">
				<Label for="cat-name">{m.common.name}</Label>
				<Input
					id="cat-name"
					bind:value={name}
					maxlength={100}
					required
					aria-invalid={!!errors.name}
				/>
			</div>
			<label class="flex items-center justify-between gap-4">
				<span class="text-sm">
					{mc.active}
					{#if editing?.locked}
						<span class="block text-xs text-muted-foreground">{mc.locked}</span>
					{/if}
				</span>
				<Switch bind:checked={active} disabled={editing?.locked} />
			</label>
			<Dialog.Footer>
				<Button type="button" variant="outline" onclick={() => (open = false)}>
					{m.common.cancel}
				</Button>
				<Button type="submit" disabled={busy || !name.trim()}>
					{busy ? m.common.saving : m.common.save}
				</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>
