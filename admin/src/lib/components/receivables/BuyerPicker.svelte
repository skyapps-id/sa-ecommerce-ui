<script lang="ts">
	import { untrack } from 'svelte';
	import { createQuery, keepPreviousData } from '@tanstack/svelte-query';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import type { StoreBuyer } from '@sa-ecommerce/api';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { Label } from '@sa-ecommerce/ui/components/ui/label/index.js';
	import BuyerDialog from './BuyerDialog.svelte';
	import { api, errorMessage } from '@sa-ecommerce/ui/api.js';
	import { formatRupiah } from '@sa-ecommerce/ui/format.js';
	import { t } from '#lib/i18n/locale.svelte.js';

	interface Props {
		buyerId: string;
		/** Typed on the sale before; starts the search and a new buyer. */
		name: string;
		phone: string;
		/** What the sale adds to their debt, to warn of the limit. */
		more: number;
		onpick: (b: StoreBuyer | null) => void;
	}
	let { buyerId, name, phone, more, onpick }: Props = $props();
	const m = $derived(t());
	const ms = $derived(m.storeSales);
	const mb = $derived(m.receivables.buyers);

	let typed = $state(untrack(() => name));
	let search = $state(untrack(() => name.trim()));
	$effect(() => {
		const v = typed.trim();
		const timer = setTimeout(() => (search = v), 250);
		return () => clearTimeout(timer);
	});
	const listQ = createQuery(() => ({
		queryKey: ['receivables', 'buyers', { search, active: true, limit: 6 }],
		queryFn: () =>
			api.admin.receivables.buyers.list({ search: search || undefined, active: true, limit: 6 }),
		placeholderData: keepPreviousData
	}));
	const found = $derived(listQ.data?.list ?? []);

	let picked = $state<StoreBuyer | null>(null);
	/** A draft only knows the id; what they owe shows once the list has them. */
	const buyer = $derived(
		picked?.id === buyerId ? picked : (found.find((b) => b.id === buyerId) ?? null)
	);
	const over = $derived(
		!!buyer?.credit_limit && Number(buyer.owed) + more > Number(buyer.credit_limit)
	);
	let adding = $state(false);

	function pick(b: StoreBuyer) {
		picked = b;
		onpick(b);
	}
	const about = (b: StoreBuyer) =>
		[
			b.phone,
			Number(b.owed) ? mb.owes(formatRupiah(b.owed)) : '',
			b.credit_limit ? mb.limitOf(formatRupiah(b.credit_limit)) : ''
		]
			.filter(Boolean)
			.join(' · ');
</script>

{#if buyerId}
	<div class="space-y-1.5">
		<p class="text-sm leading-none font-medium">{ms.buyer}</p>
		<div class="flex items-center justify-between gap-3 rounded-lg border p-3">
			<div class="min-w-0 text-sm">
				<p class="truncate font-medium">{buyer?.name ?? name}</p>
				<p class="text-xs text-muted-foreground">{buyer ? about(buyer) : phone}</p>
			</div>
			<Button type="button" variant="ghost" size="sm" onclick={() => onpick(null)}>
				{mb.change}
			</Button>
		</div>
		{#if over && buyer}
			<p class="text-xs text-destructive" role="alert">
				{ms.overLimit(formatRupiah(buyer.credit_limit ?? '0'), formatRupiah(buyer.owed))}
			</p>
		{/if}
	</div>
{:else}
	<div class="space-y-1.5">
		<Label for="buyer-search">{ms.buyer}</Label>
		<Input
			id="buyer-search"
			type="search"
			bind:value={typed}
			placeholder={mb.searchPlaceholder}
			autocomplete="off"
			onkeydown={(e) => {
				if (e.key !== 'Enter') return;
				e.preventDefault();
				if (found.length === 1 && typed.trim() === search) pick(found[0]);
			}}
		/>
		<ul class="max-h-44 divide-y overflow-y-auto rounded-lg border">
			{#each found as b (b.id)}
				<li>
					<button
						type="button"
						class="w-full px-3 py-2 text-left text-sm hover:bg-muted focus-visible:bg-muted focus-visible:outline-none"
						onclick={() => pick(b)}
					>
						<span class="font-medium">{b.name}</span>
						<span class="block text-xs text-muted-foreground">{about(b)}</span>
					</button>
				</li>
			{:else}
				<li class="px-3 py-2 text-sm text-muted-foreground">
					{listQ.isError
						? errorMessage(listQ.error)
						: listQ.isPending
							? '…'
							: search
								? mb.noMatch
								: mb.empty}
				</li>
			{/each}
		</ul>
		<Button type="button" variant="outline" size="sm" onclick={() => (adding = true)}>
			<PlusIcon aria-hidden="true" />{mb.add}
		</Button>
	</div>
{/if}

<BuyerDialog
	bind:open={adding}
	name={typed}
	phone={typed.trim() === name.trim() ? phone : ''}
	onsaved={pick}
/>
