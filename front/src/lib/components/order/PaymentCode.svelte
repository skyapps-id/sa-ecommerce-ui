<script lang="ts">
	import type { Order } from '@sa-ecommerce/api';
	import ExternalLink from '@lucide/svelte/icons/external-link';
	import FlaskConical from '@lucide/svelte/icons/flask-conical';
	import CopyButton from './CopyButton.svelte';
	import QrCode from './QrCode.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { formatRupiah } from '#lib/format.js';
	import { store, t } from '#lib/i18n/page.js';

	interface Props {
		order: Order;
		/** Where test codes are paid; empty in production. */
		simulatorUrl: string;
	}

	let { order, simulatorUrl }: Props = $props();

	const m = $derived(t().orders);
	const c = $derived(m.payCode);
	/** One payment may cover several orders. */
	const amount = $derived(order.payment?.amount ?? order.total);
	const code = $derived(order.payment?.code ?? '');
	const va = $derived(order.payment?.code_kind === 'va');
	const method = $derived(order.payment?.method ?? '');
	const steps = $derived(va ? c.vaSteps : c.qrisSteps);
</script>

<div class="overflow-hidden rounded-lg border bg-card">
	<h2 class="border-b px-4 py-3 text-sm font-semibold">{m.methods[method] ?? method}</h2>
	<div class="grid gap-5 p-4 md:grid-cols-2">
		<div class="min-w-0 space-y-4">
			{#if va}
				<div>
					<p class="text-sm text-muted-foreground">{c.vaNumber}</p>
					<div class="mt-1 flex flex-wrap items-center gap-x-3 gap-y-2">
						<p class="font-mono text-xl font-semibold tracking-wide tabular-nums sm:text-2xl">
							{code.replace(/(.{4})(?=.)/g, '$1 ')}
						</p>
						<CopyButton value={code} label={c.copyVa} />
					</div>
				</div>
			{:else}
				<figure class="flex flex-col items-center gap-2 md:items-start">
					<QrCode text={code} label={c.qrisLabel} class="size-56" />
					<figcaption class="text-sm text-muted-foreground">{store().name}</figcaption>
				</figure>
			{/if}
			<div>
				<p class="text-sm text-muted-foreground">{c.amount}</p>
				<div class="mt-1 flex flex-wrap items-center gap-x-3 gap-y-2">
					<p class="text-xl font-bold text-primary tabular-nums sm:text-2xl">
						{formatRupiah(amount)}
					</p>
					{#if va}<CopyButton value={amount} label={c.copyAmount} />{/if}
				</div>
			</div>
		</div>
		<div class="min-w-0 text-sm">
			<h3 class="font-semibold">{c.howTo}</h3>
			<ol class="mt-2 list-decimal space-y-1.5 pl-5 text-muted-foreground">
				{#each steps as step (step)}<li>{step}</li>{/each}
			</ol>
			<p class="mt-3 text-muted-foreground">{c.auto}</p>
		</div>
	</div>
	{#if simulatorUrl}
		<div class="flex flex-col gap-3 border-t border-dashed bg-muted/50 p-4 text-sm">
			<p class="flex items-start gap-2">
				<FlaskConical class="mt-0.5 size-4 shrink-0" aria-hidden="true" />
				<span><strong class="font-semibold">{c.testMode}</strong> {c.testText}</span>
			</p>
			<div class="flex flex-wrap items-center gap-x-3 gap-y-2">
				{#if !va}
					<code class="font-mono font-semibold break-all">{code}</code>
					<CopyButton value={code} label={c.copyQris} />
				{/if}
				<Button
					href={simulatorUrl}
					target="_blank"
					rel="noopener"
					variant="outline"
					size="sm"
					class="bg-card"
				>
					<ExternalLink aria-hidden="true" />{c.openSimulator}
				</Button>
			</div>
		</div>
	{/if}
</div>
