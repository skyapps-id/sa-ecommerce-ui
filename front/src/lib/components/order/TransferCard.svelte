<script lang="ts">
	import { enhance, type SubmitFunction } from '$app/forms';
	import type { BankTransfer, OrderPayment } from '@sa-ecommerce/api';
	import Clock from '@lucide/svelte/icons/clock';
	import ImageUp from '@lucide/svelte/icons/image-up';
	import LoaderCircle from '@lucide/svelte/icons/loader-circle';
	import TriangleAlert from '@lucide/svelte/icons/triangle-alert';
	import CopyButton from './CopyButton.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { formatDateTime, formatRupiah } from '#lib/format.js';
	import { currentLocale, t } from '#lib/i18n/page.js';
	import { shrinkPhoto } from '#lib/photo.js';

	interface Props {
		payment: OrderPayment;
		transfer: BankTransfer;
	}

	let { payment, transfer }: Props = $props();

	const m = $derived(t().orders);
	const mt = $derived(m.transfer);
	const amount = $derived(formatRupiah(payment.amount));
	const checking = $derived(transfer.status === 'submitted');

	let photo = $state<File | null>(null);
	let preview = $state('');
	let bad = $state(false);
	let sending = $state(false);
	/** Proof was sent, but the shopper wants to send another picture. */
	let again = $state(false);

	$effect(() => {
		if (!photo) {
			preview = '';
			return;
		}
		const url = URL.createObjectURL(photo);
		preview = url;
		return () => URL.revokeObjectURL(url);
	});

	async function pick(e: Event & { currentTarget: HTMLInputElement }) {
		const file = e.currentTarget.files?.[0];
		if (!file) return;
		bad = false;
		try {
			photo = await shrinkPhoto(file);
		} catch {
			photo = null;
			bad = true;
		}
	}

	const send: SubmitFunction = ({ formData, cancel }) => {
		if (!photo) return cancel();
		formData.set('proof', photo);
		sending = true;
		return async ({ result, update }) => {
			await update({ reset: false });
			sending = false;
			if (result.type === 'success') {
				photo = null;
				again = false;
				// The card is much shorter now: back to where the page says what happens next.
				document.getElementById('order-headline')?.scrollIntoView({ block: 'center' });
			}
		};
	};
</script>

<div class="overflow-hidden rounded-lg border bg-card">
	{#if transfer.status === 'rejected'}
		<div class="flex items-start gap-3 border-b bg-destructive/5 p-4 text-sm" role="alert">
			<TriangleAlert class="mt-0.5 size-5 shrink-0 text-destructive" aria-hidden="true" />
			<div class="min-w-0">
				<p class="font-semibold">{mt.rejected}</p>
				<p class="mt-0.5 wrap-break-word text-muted-foreground">{transfer.reject_reason}</p>
			</div>
		</div>
	{/if}
	{#if checking}
		<div class="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 p-4 text-sm">
			<div class="flex min-w-0 items-start gap-3">
				<Clock class="mt-0.5 size-5 shrink-0 text-promo" aria-hidden="true" />
				<div class="min-w-0">
					<p class="font-semibold tabular-nums">{amount} · {mt.name(transfer.bank_name)}</p>
					{#if transfer.submitted_at}
						<p class="text-muted-foreground">
							{mt.sentAt(formatDateTime(transfer.submitted_at, currentLocale()))}
						</p>
					{/if}
				</div>
			</div>
			{#if !again}
				<Button type="button" variant="ghost" size="sm" onclick={() => (again = true)}>
					{mt.replace}
				</Button>
			{/if}
		</div>
		{#if again}
			<div class="border-t p-4">{@render proof()}</div>
		{/if}
	{:else}
		<h2 class="border-b px-4 py-3 text-sm font-semibold">{mt.name(transfer.bank_name)}</h2>
		<div class="grid md:grid-cols-2">
			<div class="min-w-0 space-y-4 p-4">
				<div>
					<p class="text-sm text-muted-foreground">{mt.number}</p>
					<div class="mt-1 flex flex-wrap items-center gap-x-3 gap-y-2">
						<p class="font-mono text-xl font-semibold tracking-wide tabular-nums sm:text-2xl">
							{transfer.account_number}
						</p>
						<CopyButton value={transfer.account_number} label={mt.copyNumber} />
					</div>
					<p class="mt-1 text-sm wrap-break-word">{mt.holder(transfer.account_holder)}</p>
				</div>
				<div>
					<p class="text-sm text-muted-foreground">{mt.amount}</p>
					<div class="mt-1 flex flex-wrap items-center gap-x-3 gap-y-2">
						<!-- The last three digits are what the store looks for. -->
						<p class="text-xl font-bold tabular-nums sm:text-2xl">
							{amount.slice(0, -3)}<span class="rounded bg-promo/15 px-0.5 text-promo">
								{amount.slice(-3)}
							</span>
						</p>
						<CopyButton value={payment.amount} label={mt.copyAmount} />
					</div>
					<p class="mt-2 text-sm">
						<strong class="font-semibold">{mt.exact}</strong>
						<span class="text-muted-foreground">{mt.exactWhy}</span>
					</p>
				</div>
			</div>
			<div class="min-w-0 border-t p-4 md:border-t-0 md:border-l">
				<h3 class="text-sm font-semibold">{mt.proofTitle}</h3>
				{@render proof()}
			</div>
		</div>
	{/if}
</div>

{#snippet proof()}
	<form
		method="post"
		action="?/transfer"
		enctype="multipart/form-data"
		class="space-y-3 text-sm"
		{@attach enhance(send)}
	>
		<p class="text-muted-foreground">{mt.proofHelp}</p>
		<label
			class="flex min-h-20 cursor-pointer items-center gap-3 rounded-lg border border-dashed p-3 transition-colors hover:bg-muted/50 has-focus-visible:ring-2 has-focus-visible:ring-ring"
		>
			{#if preview}
				<img
					src={preview}
					alt={mt.preview}
					class="h-20 w-16 shrink-0 rounded-md border bg-muted object-cover"
				/>
			{:else}
				<span
					class="grid size-11 shrink-0 place-items-center rounded-lg bg-secondary text-primary"
					aria-hidden="true"
				>
					<ImageUp class="size-5" />
				</span>
			{/if}
			<span class="font-semibold">{photo ? mt.change : mt.choose}</span>
			<input
				type="file"
				name="proof"
				accept="image/*"
				required={!photo}
				onchange={pick}
				class="sr-only"
			/>
		</label>
		{#if bad}<p role="alert" class="text-destructive">{mt.badPhoto}</p>{/if}
		<div>
			<label for="transfer-sender" class="block font-medium">
				{mt.sender}
				<span class="font-normal text-muted-foreground">({t().auth.optional})</span>
			</label>
			<input
				id="transfer-sender"
				name="sender_name"
				maxlength="100"
				autocomplete="name"
				value={transfer.sender_name}
				class="mt-1 h-11 w-full rounded-md border border-input bg-background px-3 text-base shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 md:text-sm"
			/>
		</div>
		<Button type="submit" class="w-full" disabled={sending}>
			{#if sending}<LoaderCircle class="animate-spin" aria-hidden="true" />{mt.sending}
			{:else}{mt.send}{/if}
		</Button>
	</form>
{/snippet}
