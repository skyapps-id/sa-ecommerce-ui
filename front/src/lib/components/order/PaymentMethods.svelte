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
	import { payable, type PayChoice } from '#lib/order.js';

	interface Props {
		methods: PayChoice[];
		value: string;
		/** What has to be paid: some ways take no small amounts. */
		total: string;
		/** The id of the heading that names the choice. */
		labelledby: string;
	}

	let { methods, value = $bindable(), total, labelledby }: Props = $props();

	const m = $derived(t().orders);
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

<div class="grid gap-2 sm:grid-cols-2" role="radiogroup" aria-labelledby={labelledby}>
	{#each methods as method (method.code)}
		{@render card(method, icons[method.kind])}
	{/each}
</div>

{#snippet card(method: PayChoice, Icon: typeof Wallet)}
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
			<span class="block text-xs text-muted-foreground">
				{payable(method, total)
					? m.methodHelp[method.kind]
					: m.transfer.minimum(formatRupiah(method.min_amount!))}
			</span>
		</span>
	</label>
{/snippet}
