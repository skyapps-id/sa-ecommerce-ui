<script lang="ts">
	import { toast } from 'svelte-sonner';
	import type { MarketplaceOrder, MarketplaceOrderLine } from '@sa-ecommerce/api';
	import * as Dialog from '@sa-ecommerce/ui/components/ui/dialog/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { Label } from '@sa-ecommerce/ui/components/ui/label/index.js';
	import { api, errorMessage } from '@sa-ecommerce/ui/api.js';
	import { clientId } from '#lib/purchasing.js';
	import { t } from '#lib/i18n/locale.svelte.js';

	interface Props {
		open: boolean;
		order: MarketplaceOrder;
		ondone: (order: MarketplaceOrder) => void;
	}
	let { open = $bindable(), order, ondone }: Props = $props();
	const m = $derived(t());
	const mo = $derived(m.marketplace.orders);

	const left = (l: MarketplaceOrderLine) => l.qty - l.returned_qty;
	const lines = $derived(order.lines.filter((l) => left(l) > 0));

	let qty = $state<Record<string, string>>({});
	let restock = $state<Record<string, boolean>>({});
	let note = $state('');
	let done = $state(false);
	let busy = $state(false);
	/** One per opening: sending twice gives one return. */
	let request = '';
	$effect(() => {
		if (!open) return;
		qty = {};
		restock = {};
		note = '';
		done = false;
		request = clientId();
	});

	const typed = (l: MarketplaceOrderLine) => (qty[l.id] ?? '').trim();
	const amount = (l: MarketplaceOrderLine) => (/^\d{1,6}$/.test(typed(l)) ? Number(typed(l)) : 0);
	const wrong = (l: MarketplaceOrderLine) =>
		!!typed(l) && (!/^\d{1,6}$/.test(typed(l)) || amount(l) > left(l));
	const back = $derived(lines.filter((l) => amount(l) > 0));
	const all = $derived(lines.every((l) => amount(l) === left(l)));
	const ready = $derived(!lines.some(wrong) && (back.length > 0 || done));

	async function submit(e: SubmitEvent) {
		e.preventDefault();
		busy = true;
		try {
			const next = await api.admin.marketplace.returnGoods(order.id, {
				client_id: request,
				note: note.trim(),
				lines: back.map((l) => ({
					line_id: l.id,
					qty: amount(l),
					restock: restock[l.id] ?? true
				})),
				done: done || all
			});
			open = false;
			ondone(next);
		} catch (err) {
			toast.error(errorMessage(err));
		} finally {
			busy = false;
		}
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg">
		<Dialog.Header>
			<Dialog.Title>{mo.returnTitle}</Dialog.Title>
			<Dialog.Description>{mo.returnHelp}</Dialog.Description>
		</Dialog.Header>
		<form class="space-y-4" onsubmit={submit}>
			<ul class="divide-y rounded-lg border">
				{#each lines as l (l.id)}
					<li class="space-y-2 p-3 text-sm">
						<div class="flex items-start justify-between gap-3">
							<div class="min-w-0">
								<Label for="back-{l.id}" class="leading-snug">
									{[l.name, l.variation].filter(Boolean).join(' · ')}
								</Label>
								<p class="text-xs text-muted-foreground">{mo.left(left(l))}</p>
							</div>
							<Input
								id="back-{l.id}"
								inputmode="numeric"
								bind:value={() => qty[l.id] ?? '', (v) => (qty[l.id] = v)}
								placeholder="0"
								class="w-20 shrink-0 text-right font-mono"
								aria-invalid={wrong(l)}
							/>
						</div>
						{#if amount(l) > 0}
							<div class="flex items-center gap-2">
								<input
									type="checkbox"
									id="good-{l.id}"
									bind:checked={() => restock[l.id] ?? true, (v) => (restock[l.id] = v)}
									class="size-4 accent-primary"
								/>
								<Label for="good-{l.id}" class="font-normal">{mo.restock}</Label>
							</div>
						{/if}
					</li>
				{/each}
			</ul>
			{#if back.length}<p class="text-xs text-muted-foreground">{mo.restockHint}</p>{/if}
			{#if !all}
				<div class="flex items-start gap-2">
					<input
						type="checkbox"
						id="back-done"
						bind:checked={done}
						class="mt-0.5 size-4 accent-primary"
						aria-describedby="back-done-note"
					/>
					<div>
						<Label for="back-done" class="font-normal">{mo.done}</Label>
						<p id="back-done-note" class="mt-0.5 text-xs text-muted-foreground">{mo.doneHint}</p>
					</div>
				</div>
			{/if}
			<div class="space-y-1.5">
				<Label for="back-note">{mo.note}</Label>
				<Input id="back-note" bind:value={note} maxlength={300} placeholder={mo.notePlaceholder} />
			</div>
			<Dialog.Footer>
				<Button type="button" variant="outline" disabled={busy} onclick={() => (open = false)}>
					{m.common.cancel}
				</Button>
				<Button type="submit" disabled={busy || !ready}>
					{busy ? m.common.saving : m.common.save}
				</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>
