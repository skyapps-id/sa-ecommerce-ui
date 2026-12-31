<script lang="ts">
	import { createQuery } from '@tanstack/svelte-query';
	import PencilIcon from '@lucide/svelte/icons/pencil';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import SearchIcon from '@lucide/svelte/icons/search';
	import type { LedgerAccount, LedgerAccountType } from '@sa-ecommerce/api';
	import * as Table from '@sa-ecommerce/ui/components/ui/table/index.js';
	import { Badge } from '@sa-ecommerce/ui/components/ui/badge/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import AccountDialog from '#lib/components/ledger/AccountDialog.svelte';
	import LedgerNotice from '#lib/components/ledger/LedgerNotice.svelte';
	import MultiSelect from '#lib/components/MultiSelect.svelte';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import TableState from '#lib/components/layout/TableState.svelte';
	import { api } from '@sa-ecommerce/ui/api.js';
	import { formatLedger, accountName, byClass, TYPE_CLASS } from '#lib/ledger.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';
	import { may } from '#lib/session.svelte.js';

	const TYPES = Object.keys(TYPE_CLASS) as LedgerAccountType[];
	const m = $derived(t());
	const ma = $derived(m.accounting);
	const mc = $derived(ma.chart);

	const listQ = createQuery(() => ({
		queryKey: ['ledger', 'accounts'],
		queryFn: () => api.admin.ledger.accounts.list()
	}));
	let search = $state('');
	let types = $state<LedgerAccountType[]>([]);
	const groups = $derived.by(() => {
		const q = search.trim().toLowerCase();
		return byClass(
			(listQ.data ?? []).filter(
				(a) =>
					(!types.length || types.includes(a.type)) &&
					(!q || `${a.code} ${a.name} ${a.name_en}`.toLowerCase().includes(q))
			)
		);
	});

	let open = $state(false);
	let editing = $state<LedgerAccount | null>(null);
	function edit(a: LedgerAccount | null) {
		editing = a;
		open = true;
	}
</script>

<PageHeader title={mc.title} description={mc.description}>
	{#snippet actions()}
		{#if may('ledger.manage')}
			<Button onclick={() => edit(null)}><PlusIcon aria-hidden="true" />{mc.add}</Button>
		{/if}
	{/snippet}
</PageHeader>

<LedgerNotice />

<div class="grid gap-3 sm:grid-cols-[minmax(0,1fr)_16rem]">
	<div class="relative">
		<label for="acc-search" class="sr-only">{mc.search}</label>
		<SearchIcon
			class="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
			aria-hidden="true"
		/>
		<Input id="acc-search" type="search" bind:value={search} placeholder={mc.search} class="pl-8" />
	</div>
	<MultiSelect
		bind:value={types}
		options={TYPES.map((value) => ({ value, label: ma.types[value] }))}
		label={ma.type}
		allLabel={mc.allTypes}
		class="w-full min-w-0"
	/>
</div>

<div class="overflow-hidden rounded-xl border bg-card shadow-xs">
	<Table.Root>
		<Table.Header>
			<Table.Row>
				<Table.Head class="hidden w-28 pl-5 sm:table-cell">{ma.code}</Table.Head>
				<Table.Head class="max-sm:pl-5">{ma.account}</Table.Head>
				<Table.Head class="hidden md:table-cell">{ma.type}</Table.Head>
				<Table.Head class="text-right">{ma.balance}</Table.Head>
				<Table.Head class="w-0"><span class="sr-only">{m.common.actions}</span></Table.Head>
			</Table.Row>
		</Table.Header>
		<Table.Body>
			{#if groups.length === 0}
				<TableState cols={5} pending={listQ.isPending} error={listQ.error} empty={mc.noMatch} />
			{/if}
			{#each groups as g (g.key)}
				<Table.Row class="bg-muted/40 hover:bg-muted/40">
					<Table.Head colspan={5} scope="colgroup" class="h-auto py-2.5 pl-5 whitespace-normal">
						<span class="font-semibold text-foreground">{ma.classes[g.key]}</span>
						<span
							class="block text-xs font-normal tracking-normal text-muted-foreground normal-case"
						>
							{ma.explain[g.key]}
						</span>
					</Table.Head>
				</Table.Row>
				{#each g.accounts as a (a.id)}
					<Table.Row class={cn(!a.is_active && 'text-muted-foreground')}>
						<Table.Cell class="hidden pl-5 font-mono text-xs sm:table-cell">{a.code}</Table.Cell>
						<Table.Cell class="whitespace-normal max-sm:pl-5">
							<a href="/general-ledger?account={a.id}" class="font-medium hover:underline">
								{accountName(a, locale.current)}
							</a>
							{#if a.is_controlled}
								<Badge variant="secondary" class="ml-1 max-sm:hidden" title={mc.automaticHelp}>
									{mc.automatic}
								</Badge>
							{/if}
							{#if !a.is_active}
								<Badge variant="muted" class="ml-1">{m.common.inactive}</Badge>
							{/if}
							<p class="text-xs text-muted-foreground sm:hidden">
								<span class="font-mono">{a.code}</span>{a.is_controlled ? ` · ${mc.automatic}` : ''}
							</p>
						</Table.Cell>
						<Table.Cell class="hidden text-muted-foreground md:table-cell">
							{ma.types[a.type]}
						</Table.Cell>
						<Table.Cell
							class={cn('text-right tabular-nums', a.balance === '0' && 'text-muted-foreground')}
						>
							{formatLedger(a.balance)}
						</Table.Cell>
						<Table.Cell>
							{#if may('ledger.manage')}
								<Button
									variant="ghost"
									size="icon-sm"
									aria-label="{mc.editTitle}: {accountName(a, locale.current)}"
									title={mc.editTitle}
									onclick={() => edit(a)}
								>
									<PencilIcon aria-hidden="true" />
								</Button>
							{/if}
						</Table.Cell>
					</Table.Row>
				{/each}
			{/each}
		</Table.Body>
	</Table.Root>
</div>

<AccountDialog bind:open {editing} />
