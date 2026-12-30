<script lang="ts">
	import { enhance } from '$app/forms';
	import { codeMessage, type Bank, type BankAccount, type Order } from '@sa-ecommerce/api';
	import CheckIcon from '@lucide/svelte/icons/check';
	import LandmarkIcon from '@lucide/svelte/icons/landmark';
	import LoaderCircle from '@lucide/svelte/icons/loader-circle';
	import TriangleAlert from '@lucide/svelte/icons/triangle-alert';
	import RefundAccountFields from '#lib/components/bank/RefundAccountFields.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { formatDate, formatRupiah } from '#lib/format.js';
	import type { FormFailure } from '#lib/forms.js';
	import { currentLocale, t } from '#lib/i18n/page.js';
	import { cn } from '#lib/utils.js';

	interface Props {
		order: Order;
		refund: NonNullable<Order['refund']>;
		banks: Bank[];
		accounts: BankAccount[];
		guest: boolean;
	}

	let { order, refund, banks, accounts, guest }: Props = $props();

	const m = $derived(t().orders.refund);
	const waiting = $derived(refund.status === 'waiting_account');
	const steps = $derived([
		{ label: m.opened, done: true },
		{ label: m.account, done: !waiting },
		{ label: m.sent, done: refund.status === 'done' }
	]);
	const now = $derived(steps.findIndex((s) => !s.done));

	let changing = $state(false);
	let sending = $state(false);
	let failure = $state<FormFailure>({});
	const asking = $derived(waiting || (changing && refund.status === 'ready'));
</script>

<section class="rounded-2xl border bg-card p-5 sm:p-6" aria-labelledby="sec-refund">
	<div class="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
		<h2 id="sec-refund" class="text-lg font-semibold">{m.title}</h2>
		<p class="font-heading text-xl font-semibold tabular-nums">{formatRupiah(refund.amount)}</p>
	</div>

	<ol class="mt-5 grid grid-cols-3">
		{#each steps as step, i (step.label)}
			<li
				class="relative flex flex-col items-center gap-2 text-center text-sm"
				aria-current={i === now ? 'step' : undefined}
			>
				{#if i > 0}
					<span
						class={cn(
							'absolute top-3.5 right-1/2 h-0.5 w-full',
							step.done ? 'bg-primary' : 'bg-border'
						)}
						aria-hidden="true"
					></span>
				{/if}
				<span
					class={cn(
						'relative z-10 grid size-7 place-items-center rounded-full border-2 text-xs font-semibold',
						step.done
							? 'border-primary bg-primary text-primary-foreground'
							: i === now
								? 'border-primary bg-card text-primary'
								: 'border-border bg-card text-muted-foreground'
					)}
					aria-hidden="true"
				>
					{#if step.done}<CheckIcon class="size-4" />{:else}{i + 1}{/if}
				</span>
				<span class={cn('px-1', i > now && now >= 0 && 'text-muted-foreground')}>{step.label}</span>
			</li>
		{/each}
	</ol>

	{#if refund.account?.reject_reason}
		<div role="alert" class="mt-5 flex items-start gap-3 rounded-xl bg-promo/10 p-4 text-sm">
			<TriangleAlert class="mt-0.5 size-5 shrink-0 text-promo" aria-hidden="true" />
			<div class="min-w-0">
				<p class="font-semibold">{m.rejected}</p>
				<p class="mt-0.5 wrap-break-word">
					{refund.account.bank_name}
					{refund.account.account_number}: {refund.account.reject_reason}
				</p>
				<p class="mt-0.5 text-muted-foreground">{m.rejectedHelp}</p>
			</div>
		</div>
	{:else if waiting}
		<p class="mt-5 text-sm text-muted-foreground">{m.waiting}</p>
	{:else}
		<div class="mt-5 flex flex-wrap items-center gap-4 rounded-xl bg-muted/60 p-4 text-sm">
			<span
				class="grid size-10 shrink-0 place-items-center rounded-lg bg-card text-primary"
				aria-hidden="true"
			>
				<LandmarkIcon class="size-5" />
			</span>
			<div class="min-w-0 flex-1 basis-48">
				{#if refund.account}
					<p class="font-semibold">
						{refund.account.bank_name}
						<span class="font-normal tabular-nums">{refund.account.account_number}</span>
					</p>
					<p class="wrap-break-word">{refund.account.account_holder}</p>
				{/if}
				<p class="text-muted-foreground">
					{#if refund.status !== 'done'}{m.ready}
					{:else}
						{#if refund.via_gateway}{m.gateway}{/if}
						{refund.done_on ? m.done(formatDate(refund.done_on, currentLocale())) : ''}
					{/if}
				</p>
			</div>
			{#if refund.status === 'ready' && !changing}
				<Button
					type="button"
					variant="outline"
					class="bg-card max-sm:w-full"
					onclick={() => (changing = true)}
				>
					{m.change}
				</Button>
			{/if}
		</div>
	{/if}

	{#if asking}
		<form
			method="post"
			action="?/refundAccount"
			class="mt-5 max-w-xl space-y-4"
			{@attach enhance(() => {
				sending = true;
				failure = {};
				return async ({ result, update }) => {
					await update({ reset: false });
					sending = false;
					if (result.type === 'failure') failure = result.data ?? {};
					if (result.type === 'success') changing = false;
				};
			})}
		>
			{#if failure.code && !Object.keys(failure.errors ?? {}).length}
				<p role="alert" class="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
					{codeMessage(failure.code, currentLocale())}
				</p>
			{/if}
			{#key order.order_no}
				<RefundAccountFields {banks} {accounts} {guest} errors={failure.errors} />
			{/key}
			<div class="flex flex-col gap-2 sm:flex-row">
				<Button type="submit" disabled={sending}>
					{#if sending}<LoaderCircle class="animate-spin" aria-hidden="true" />{m.sending}
					{:else}{m.send}{/if}
				</Button>
				{#if !waiting}
					<Button
						type="button"
						variant="ghost"
						disabled={sending}
						onclick={() => (changing = false)}
					>
						{m.keep}
					</Button>
				{/if}
			</div>
		</form>
	{/if}
</section>
