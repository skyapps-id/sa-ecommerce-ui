<script lang="ts">
	import HandCoins from '@lucide/svelte/icons/hand-coins';
	import ArrowRightLeft from '@lucide/svelte/icons/arrow-right-left';
	import CreditCard from '@lucide/svelte/icons/credit-card';
	import Landmark from '@lucide/svelte/icons/landmark';
	import Store from '@lucide/svelte/icons/store';
	import QrCode from '@lucide/svelte/icons/qr-code';
	import Wallet from '@lucide/svelte/icons/wallet';
	import { t } from '#lib/i18n/page.js';
	import { formatRupiah } from '#lib/format.js';
	import { payable, payGroups, type PayChoice } from '#lib/order.js';

	interface Props {
		methods: PayChoice[];
		value: string;
		/** What has to be paid: some ways take no small amounts. */
		total: string;
		/** The id of the heading that names the choice. */
		labelledby: string;
	}

	let { methods, value = $bindable(), total, labelledby }: Props = $props();

	const uid = $props.id();
	const m = $derived(t().orders);
	const groups = $derived(
		payGroups(methods).map((g, _, all) => ({
			...g,
			titled: all.length > 1,
			// All the same way to pay: explained once, under the group's name.
			shared:
				all.length > 1 &&
				g.choices.length > 1 &&
				g.choices.every((c) => c.kind === g.choices[0].kind)
		}))
	);
	const icons = {
		va: Landmark,
		qris: QrCode,
		ewallet: Wallet,
		card: CreditCard,
		store: Store,
		cod: HandCoins,
		transfer: ArrowRightLeft,
		online: CreditCard
	};
</script>

<div class="space-y-5" role="radiogroup" aria-labelledby={labelledby}>
	{#each groups as { group, choices, titled, shared } (group)}
		<div role="group" aria-labelledby={titled ? `${uid}-${group}` : labelledby}>
			{#if titled}
				<div class="mb-2">
					<p id="{uid}-{group}" class="text-sm font-semibold">{m.methodGroups[group]}</p>
					{#if shared}
						<p class="text-xs text-muted-foreground">{m.methodHelp[choices[0].kind]}</p>
					{/if}
				</div>
			{/if}
			<div class="grid gap-2 sm:grid-cols-2">
				{#each choices as method (method.code)}
					{@render card(method, icons[method.kind], !shared)}
				{/each}
			</div>
		</div>
	{/each}
</div>

{#snippet card(method: PayChoice, Icon: typeof Wallet, help: boolean)}
	<label
		class="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border bg-card p-3 transition-colors hover:bg-muted/50 has-checked:border-primary has-checked:bg-secondary/50 has-focus-visible:ring-2 has-focus-visible:ring-ring has-disabled:cursor-not-allowed has-disabled:bg-muted/50 sm:last:odd:col-span-2"
	>
		<input
			type="radio"
			name="payment_method"
			value={method.code}
			bind:group={value}
			required
			disabled={!payable(method, total)}
			class="size-4 shrink-0 accent-primary"
		/>
		<Icon class="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
		<span class="min-w-0 text-sm">
			<span class="block font-semibold">{m.methods[method.code] || method.name}</span>
			{#if !payable(method, total)}
				<span class="block text-xs text-muted-foreground">
					{m.transfer.minimum(formatRupiah(method.min_amount!))}
				</span>
			{:else if help}
				<span class="block text-xs text-muted-foreground">{m.methodHelp[method.kind]}</span>
			{/if}
		</span>
	</label>
{/snippet}
