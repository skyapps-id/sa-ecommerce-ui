<script lang="ts">
	import { page as appPage } from '$app/state';
	import {
		createMutation,
		createQuery,
		keepPreviousData,
		useQueryClient
	} from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import CopyIcon from '@lucide/svelte/icons/copy';
	import PencilIcon from '@lucide/svelte/icons/pencil';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import SearchIcon from '@lucide/svelte/icons/search';
	import Trash2Icon from '@lucide/svelte/icons/trash-2';
	import type { Voucher } from '@sa-ecommerce/api';
	import * as AlertDialog from '@sa-ecommerce/ui/components/ui/alert-dialog/index.js';
	import * as Dialog from '@sa-ecommerce/ui/components/ui/dialog/index.js';
	import * as Table from '@sa-ecommerce/ui/components/ui/table/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { Switch } from '@sa-ecommerce/ui/components/ui/switch/index.js';
	import Pager from '#lib/components/layout/Pager.svelte';
	import TableState from '#lib/components/layout/TableState.svelte';
	import FormField from '#lib/components/promotions/FormField.svelte';
	import NumberInput from '#lib/components/promotions/NumberInput.svelte';
	import { api, errorMessage } from '@sa-ecommerce/ui/api.js';
	import { MAX_CODES, validCode } from '#lib/promotions.js';
	import { formatQty, nativeSelect } from '#lib/stock.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';
	import { may } from '#lib/session.svelte.js';

	const m = $derived(t());
	const mp = $derived(m.promotions);
	const mv = $derived(mp.vouchers);
	const id = $derived(appPage.params.id ?? '');
	const queryClient = useQueryClient();

	const promotionQ = createQuery(() => ({
		queryKey: ['promotions', 'detail', id],
		queryFn: () => api.admin.promotions.get(id)
	}));
	const locked = $derived(promotionQ.data?.status === 'ended' || !may('promotion.manage'));

	let searchInput = $state('');
	let search = $state('');
	let page = $state(1);
	$effect(() => {
		const v = searchInput.trim();
		const timer = setTimeout(() => {
			if (v !== search) {
				search = v;
				page = 1;
			}
		}, 300);
		return () => clearTimeout(timer);
	});

	const listQ = createQuery(() => ({
		queryKey: ['promotions', 'vouchers', id, { search, page }],
		queryFn: () =>
			api.admin.promotions.vouchers.list(id, { q: search || undefined, page, limit: 20 }),
		placeholderData: keepPreviousData
	}));
	const rows = $derived(listQ.data?.list ?? []);
	const count = (n: number) => formatQty(n, locale.current);

	function refresh() {
		void queryClient.invalidateQueries({ queryKey: ['promotions', 'vouchers', id] });
		void queryClient.invalidateQueries({ queryKey: ['promotions', 'list'] });
	}

	// Add codes
	let adding = $state(false);
	let mode = $state<'one' | 'many'>('one');
	let code = $state('');
	let amount = $state('100');
	let prefix = $state('');
	let limit = $state('');
	let error = $state('');

	function openAdd() {
		mode = 'one';
		code = prefix = limit = error = '';
		amount = '100';
		adding = true;
	}

	const add = createMutation(() => ({
		mutationFn: () => {
			const usage_limit = limit ? Number(limit) : null;
			return api.admin.promotions.vouchers.add(
				id,
				mode === 'one'
					? { code: code.trim(), usage_limit }
					: { count: Number(amount), prefix: prefix.trim(), usage_limit }
			);
		},
		onSuccess: ({ added }) => {
			adding = false;
			page = 1;
			refresh();
			toast.success(mv.added(count(added)));
		},
		onError: (e) => (error = errorMessage(e))
	}));

	function submitAdd(e: SubmitEvent) {
		e.preventDefault();
		error = '';
		if (mode === 'one' && !validCode(code)) error = mp.problems.code;
		else if (mode === 'many' && !(Number(amount) >= 1 && Number(amount) <= MAX_CODES)) {
			error = mv.countHelp;
		} else if (mode === 'many' && !/^[A-Za-z0-9-]{0,20}$/.test(prefix.trim())) {
			error = mp.problems.code;
		} else if (limit && Number(limit) < 1) error = mp.problems.usage_limit;
		else add.mutate();
	}

	// Change one code
	let editing = $state<Voucher | null>(null);
	let editLimit = $state('');
	let deleting = $state<Voucher | null>(null);

	const update = createMutation(() => ({
		mutationFn: (v: Pick<Voucher, 'id' | 'usage_limit' | 'is_active'>) =>
			api.admin.promotions.vouchers.update(id, v.id, {
				usage_limit: v.usage_limit,
				is_active: v.is_active
			}),
		onSuccess: () => {
			editing = null;
			refresh();
			toast.success(mv.saved);
		},
		onError: (e) => {
			refresh();
			toast.error(errorMessage(e));
		}
	}));
	const remove = createMutation(() => ({
		mutationFn: (v: Voucher) => api.admin.promotions.vouchers.remove(id, v.id),
		onSuccess: () => {
			refresh();
			toast.success(mv.removed);
		},
		onError: (e) => toast.error(errorMessage(e)),
		onSettled: () => (deleting = null)
	}));

	async function copy(v: Voucher) {
		await navigator.clipboard.writeText(v.code);
		toast.success(mv.copied);
	}
</script>

<div class="flex flex-wrap items-center justify-between gap-3">
	<div class="relative w-full sm:max-w-xs">
		<label for="voucher-search" class="sr-only">{mv.search}</label>
		<SearchIcon
			class="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
			aria-hidden="true"
		/>
		<Input
			id="voucher-search"
			type="search"
			bind:value={searchInput}
			placeholder={mv.search}
			class="pl-8"
		/>
	</div>
	{#if !locked}
		<Button onclick={openAdd} class="max-sm:w-full">
			<PlusIcon aria-hidden="true" />
			{mv.add}
		</Button>
	{/if}
</div>

<div class="overflow-hidden rounded-xl border bg-card shadow-xs">
	<Table.Root>
		<Table.Header>
			<Table.Row>
				<Table.Head>{mp.code}</Table.Head>
				<Table.Head class="text-right">{mv.used}</Table.Head>
				<Table.Head>{mv.active}</Table.Head>
				<Table.Head class="text-right"><span class="sr-only">{m.common.actions}</span></Table.Head>
			</Table.Row>
		</Table.Header>
		<Table.Body>
			{#if rows.length === 0}
				<TableState
					cols={4}
					pending={listQ.isPending}
					error={listQ.error}
					empty={search ? mv.noMatch : mv.none}
				/>
			{:else}
				{#each rows as v (v.id)}
					<Table.Row>
						<Table.Cell class="w-full min-w-36">
							<span class="flex items-center gap-1">
								<span class="font-mono font-medium break-all whitespace-normal">{v.code}</span>
								<Button
									variant="ghost"
									size="icon-sm"
									class="text-muted-foreground"
									aria-label={mv.copy(v.code)}
									title={mv.copy(v.code)}
									onclick={() => copy(v)}
								>
									<CopyIcon aria-hidden="true" />
								</Button>
							</span>
						</Table.Cell>
						<Table.Cell class="text-right tabular-nums">
							{v.usage_limit ? mp.usedOf(count(v.used), count(v.usage_limit)) : count(v.used)}
						</Table.Cell>
						<Table.Cell>
							<Switch
								bind:checked={() => v.is_active, (on) => update.mutate({ ...v, is_active: on })}
								disabled={locked || update.isPending}
								aria-label={mv.toggle(v.code)}
							/>
						</Table.Cell>
						<Table.Cell class="pl-0 text-right sm:pl-3">
							<div class="flex justify-end sm:gap-1">
								<Button
									variant="ghost"
									size="icon-sm"
									disabled={locked}
									aria-label={mv.edit(v.code)}
									title={mv.edit(v.code)}
									onclick={() => {
										editing = v;
										editLimit = v.usage_limit ? String(v.usage_limit) : '';
									}}
								>
									<PencilIcon aria-hidden="true" />
								</Button>
								<Button
									variant="ghost"
									size="icon-sm"
									class="text-destructive hover:text-destructive"
									disabled={locked || v.used > 0}
									aria-label={mv.remove(v.code)}
									title={mv.remove(v.code)}
									onclick={() => (deleting = v)}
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

<Pager bind:page hasMore={listQ.data?.pagination.has_more ?? false} />

<Dialog.Root bind:open={adding}>
	<Dialog.Content>
		<Dialog.Header>
			<Dialog.Title>{mv.addTitle}</Dialog.Title>
			<Dialog.Description>{mv.addHelp}</Dialog.Description>
		</Dialog.Header>
		<form onsubmit={submitAdd} novalidate class="space-y-4">
			<div class="grid gap-x-4 gap-y-3 sm:grid-cols-2">
				<FormField id="voucher-mode" label={mv.mode}>
					{#snippet children(a)}
						<select {...a} bind:value={mode} class={cn(nativeSelect, 'w-full')}>
							<option value="one">{mv.one}</option>
							<option value="many">{mv.many}</option>
						</select>
					{/snippet}
				</FormField>
				{#if mode === 'one'}
					<FormField id="voucher-code" label={mp.code}>
						{#snippet children(a)}
							<Input
								{...a}
								bind:value={code}
								maxlength={30}
								autocomplete="off"
								spellcheck="false"
								class="font-mono uppercase"
							/>
						{/snippet}
					</FormField>
				{:else}
					<FormField id="voucher-count" label={mv.count} help={mv.countHelp}>
						{#snippet children(a)}<NumberInput {...a} bind:value={amount} />{/snippet}
					</FormField>
					<FormField id="voucher-prefix" label={mv.prefix} help={mv.prefixHelp}>
						{#snippet children(a)}
							<Input
								{...a}
								bind:value={prefix}
								maxlength={20}
								autocomplete="off"
								spellcheck="false"
								class="font-mono uppercase"
							/>
						{/snippet}
					</FormField>
				{/if}
				<FormField
					id="voucher-limit"
					label={mv.limit}
					help={mv.limitHelp}
					class={mode === 'one' ? 'sm:col-span-2' : ''}
				>
					{#snippet children(a)}
						<NumberInput {...a} bind:value={limit} placeholder={mp.optional} />
					{/snippet}
				</FormField>
			</div>
			{#if error}<p class="text-sm text-destructive" role="alert">{error}</p>{/if}
			<Dialog.Footer>
				<Button type="button" variant="outline" onclick={() => (adding = false)}>
					{m.common.cancel}
				</Button>
				<Button type="submit" disabled={add.isPending}>
					{add.isPending ? m.common.saving : mode === 'one' ? m.common.save : mv.create}
				</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>

<Dialog.Root open={editing !== null} onOpenChange={(o) => !o && (editing = null)}>
	<Dialog.Content>
		<Dialog.Header>
			<Dialog.Title>{mv.editTitle(editing?.code ?? '')}</Dialog.Title>
		</Dialog.Header>
		<form
			class="space-y-4"
			onsubmit={(e) => {
				e.preventDefault();
				if (!editing) return;
				update.mutate({ ...editing, usage_limit: Number(editLimit) || null });
			}}
		>
			<FormField id="voucher-edit-limit" label={mv.limit} help={mv.limitHelp}>
				{#snippet children(a)}
					<NumberInput {...a} bind:value={editLimit} placeholder={mp.optional} />
				{/snippet}
			</FormField>
			<Dialog.Footer>
				<Button type="button" variant="outline" onclick={() => (editing = null)}>
					{m.common.cancel}
				</Button>
				<Button type="submit" disabled={update.isPending}>
					{update.isPending ? m.common.saving : m.common.save}
				</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>

<AlertDialog.Root open={deleting !== null} onOpenChange={(o) => !o && (deleting = null)}>
	<AlertDialog.Content>
		<AlertDialog.Header>
			<AlertDialog.Title>{mv.deleteTitle(deleting?.code ?? '')}</AlertDialog.Title>
			<AlertDialog.Description>{mv.deleteText}</AlertDialog.Description>
		</AlertDialog.Header>
		<AlertDialog.Footer>
			<AlertDialog.Cancel>{m.common.cancel}</AlertDialog.Cancel>
			<AlertDialog.Action
				variant="destructive"
				disabled={remove.isPending}
				onclick={() => deleting && remove.mutate(deleting)}
			>
				{m.common.delete}
			</AlertDialog.Action>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>
