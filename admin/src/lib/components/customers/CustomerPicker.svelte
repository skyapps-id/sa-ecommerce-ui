<script lang="ts">
	import { untrack } from 'svelte';
	import { createQuery, keepPreviousData } from '@tanstack/svelte-query';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import UserPlusIcon from '@lucide/svelte/icons/user-plus';
	import XIcon from '@lucide/svelte/icons/x';
	import type { PickCustomer } from '@sa-ecommerce/api';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { Label } from '@sa-ecommerce/ui/components/ui/label/index.js';
	import CustomerDialog from './CustomerDialog.svelte';
	import { api, errorMessage } from '@sa-ecommerce/ui/api.js';
	import { formatRupiah } from '@sa-ecommerce/ui/format.js';
	import { t } from '#lib/i18n/locale.svelte.js';

	interface Props {
		customerId: string;
		/** As written on the sale; a draft only knows these and the id. */
		name: string;
		phone: string;
		/** A credit sale needs somebody who may owe. */
		credit?: boolean;
		/** What the sale adds to their debt, to warn of the limit. */
		more?: number;
		disabled?: boolean;
		onpick: (c: Pick<PickCustomer, 'id' | 'name' | 'phone'> | null) => void;
	}
	let {
		customerId,
		name,
		phone,
		credit = false,
		more = 0,
		disabled = false,
		onpick
	}: Props = $props();
	const m = $derived(t());
	const ms = $derived(m.storeSales);
	const mc = $derived(m.customers);

	let typed = $state(untrack(() => (customerId ? '' : name)));
	let search = $state('');
	let open = $state(false);
	let active = $state(0);
	$effect(() => {
		const v = typed.trim();
		const timer = setTimeout(() => (search = v), 250);
		return () => clearTimeout(timer);
	});
	const listQ = createQuery(() => ({
		queryKey: ['customers', 'pick', search],
		queryFn: () => api.admin.storeSales.customers(search || undefined),
		enabled: open,
		placeholderData: keepPreviousData
	}));
	const found = $derived(listQ.data?.list ?? []);
	$effect(() => {
		void found;
		active = 0;
	});

	let picked = $state<PickCustomer | null>(null);
	// What the customer of a draft owes by now.
	const knownQ = createQuery(() => ({
		queryKey: ['customers', 'pick', 'known', customerId],
		queryFn: async () =>
			(await api.admin.storeSales.customers(phone || name, 50)).list.find(
				(c) => c.id === customerId
			) ?? null,
		enabled: !!customerId && picked?.id !== customerId
	}));
	const customer = $derived(picked?.id === customerId ? picked : (knownQ.data ?? null));
	const over = $derived(
		credit &&
			!!customer?.credit_limit &&
			Number(customer.owed) + more > Number(customer.credit_limit)
	);

	let adding = $state(false);
	let field = $state<HTMLInputElement | null>(null);

	function pick(c: PickCustomer) {
		picked = c;
		typed = '';
		open = false;
		onpick(c);
	}
	/** Somebody already has the phone or email typed for a new customer. */
	function pickExisting(id: string, existing: string) {
		typed = '';
		open = false;
		onpick({ id, name: existing, phone: '' });
	}
	function add() {
		open = false;
		adding = true;
	}

	function keydown(e: KeyboardEvent) {
		if (e.key === 'Escape') {
			open = false;
			return;
		}
		// Enter never submits the sale from here.
		if (e.key === 'Enter') e.preventDefault();
		if (!open) {
			if (e.key === 'ArrowDown') {
				e.preventDefault();
				open = true;
			}
			return;
		}
		// The last entry adds a new customer.
		const n = found.length + 1;
		if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
			e.preventDefault();
			active = (active + (e.key === 'ArrowDown' ? 1 : n - 1)) % n;
		} else if (e.key === 'Enter' && typed.trim() === search && !listQ.isFetching) {
			if (active < found.length) pick(found[active]);
			else add();
		}
	}

	const contact = (c: PickCustomer) => [c.phone, c.email].filter(Boolean).join(' · ');
	const debt = (c: PickCustomer) =>
		[
			Number(c.owed) ? mc.owes(formatRupiah(c.owed)) : '',
			c.credit_limit ? mc.limitOf(formatRupiah(c.credit_limit)) : ''
		]
			.filter(Boolean)
			.join(' · ');

	const typedPhone = $derived(/^[+\d][\d\s().-]{5,}$/.test(typed.trim()) ? typed.trim() : '');
	const typedEmail = $derived(typed.includes('@') ? typed.trim() : '');
</script>

<div class="space-y-1.5">
	<Label for="sale-customer">{ms.customer}</Label>
	<div class="flex gap-2">
		<div class="relative min-w-0 flex-1">
			{#if customerId}
				<Input
					id="sale-customer"
					value={customer?.name ?? name}
					readonly
					title={customer ? contact(customer) : phone}
					class="truncate pr-9"
					aria-describedby="sale-customer-hint"
				/>
				<Button
					type="button"
					variant="ghost"
					size="icon-sm"
					class="absolute top-1/2 right-1 -translate-y-1/2 text-muted-foreground"
					{disabled}
					aria-label={mc.change}
					title={mc.change}
					onclick={() => {
						onpick(null);
						setTimeout(() => field?.focus());
					}}
				>
					<XIcon aria-hidden="true" />
				</Button>
			{:else}
				<Input
					bind:ref={field}
					id="sale-customer"
					type="search"
					bind:value={typed}
					{disabled}
					placeholder={credit ? ms.pickCustomer : ms.anyone}
					autocomplete="off"
					role="combobox"
					aria-expanded={open}
					aria-controls="sale-customer-list"
					aria-autocomplete="list"
					aria-activedescendant={open ? `sale-customer-${active}` : undefined}
					aria-describedby="sale-customer-hint"
					title={mc.pickPlaceholder}
					onfocus={() => (open = true)}
					onclick={() => (open = true)}
					oninput={() => {
						open = true;
						// A name typed on an older draft goes once it is changed.
						if (name) onpick(null);
					}}
					onblur={() =>
						setTimeout(() => {
							open = false;
							if (!adding) typed = customerId ? '' : name;
						}, 150)}
					onkeydown={keydown}
				/>
				{#if open}
					<ul
						id="sale-customer-list"
						role="listbox"
						aria-label={ms.customer}
						class="absolute z-20 mt-1 max-h-80 w-full min-w-72 overflow-y-auto rounded-md border bg-popover p-1 shadow-md"
					>
						{#each found as c, i (c.id)}
							<li id="sale-customer-{i}" role="option" aria-selected={i === active}>
								<button
									type="button"
									tabindex="-1"
									class="flex w-full items-center justify-between gap-3 rounded-sm px-2 py-2 text-left text-sm {i ===
									active
										? 'bg-accent text-accent-foreground'
										: 'hover:bg-accent/60'}"
									onmousedown={(e) => e.preventDefault()}
									onclick={() => pick(c)}
								>
									<span class="min-w-0">
										<span class="block truncate font-medium">{c.name}</span>
										<span class="block truncate text-xs text-muted-foreground">{contact(c)}</span>
									</span>
									<span class="shrink-0 text-xs text-muted-foreground tabular-nums">
										{Number(c.owed) ? mc.owes(formatRupiah(c.owed)) : ''}
									</span>
								</button>
							</li>
						{:else}
							<li role="presentation" class="px-2 py-3 text-center text-sm text-muted-foreground">
								{listQ.isError
									? errorMessage(listQ.error)
									: listQ.isFetching
										? '…'
										: search
											? mc.noMatch
											: mc.none}
							</li>
						{/each}
						<li
							id="sale-customer-{found.length}"
							role="option"
							aria-selected={active === found.length}
							class="border-t pt-1"
						>
							<button
								type="button"
								tabindex="-1"
								class="flex w-full items-center gap-2 rounded-sm px-2 py-2 text-left text-sm font-medium {active ===
								found.length
									? 'bg-accent text-accent-foreground'
									: 'hover:bg-accent/60'}"
								onmousedown={(e) => e.preventDefault()}
								onclick={add}
							>
								<UserPlusIcon class="size-4" aria-hidden="true" />
								{mc.add}{typed.trim() ? `: ${typed.trim()}` : ''}
							</button>
						</li>
					</ul>
				{/if}
			{/if}
		</div>
		{#if !customerId}
			<Button
				type="button"
				variant="outline"
				size="icon"
				class="shrink-0"
				{disabled}
				aria-label={mc.add}
				title={mc.add}
				onclick={add}
			>
				<PlusIcon aria-hidden="true" />
			</Button>
		{/if}
	</div>
	{#if credit && customer && !customer.credit_allowed}
		<p id="sale-customer-hint" class="text-xs text-destructive" role="alert">{ms.noCredit}</p>
	{:else if over && customer}
		<p id="sale-customer-hint" class="text-xs text-destructive" role="alert">
			{ms.overLimit(formatRupiah(customer.credit_limit ?? '0'), formatRupiah(customer.owed))}
		</p>
	{:else if customer && debt(customer)}
		<p id="sale-customer-hint" class="text-xs text-muted-foreground">{debt(customer)}</p>
	{/if}
</div>

<CustomerDialog
	bind:open={adding}
	name={typedPhone || typedEmail ? '' : typed}
	phone={typedPhone}
	email={typedEmail}
	onsaved={pick}
	onexisting={pickExisting}
/>
