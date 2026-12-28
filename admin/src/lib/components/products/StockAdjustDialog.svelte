<script lang="ts">
	import { createMutation, useQueryClient } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import { api, errorMessage } from '#lib/api.js';
	import type { StockTarget } from '#lib/products.js';
	import { t } from '#lib/i18n/locale.svelte.js';

	interface Props {
		open: boolean;
		variant: StockTarget | null;
	}

	let { open = $bindable(), variant }: Props = $props();

	const queryClient = useQueryClient();
	const m = $derived(t());
	const ms = $derived(m.stock);

	let mode = $state<'add' | 'remove'>('add');
	let amount = $state('');
	let note = $state('');

	$effect(() => {
		if (!open) return;
		mode = 'add';
		amount = '';
		note = '';
	});

	const qty = $derived(Math.trunc(Number(amount)) || 0);
	const delta = $derived(mode === 'add' ? qty : -qty);
	const after = $derived((variant?.stockOnHand ?? 0) + delta);
	const tooLow = $derived(after < (variant?.stockReserved ?? 0));

	const save = createMutation(() => ({
		mutationFn: () => api.admin.products.adjustStock(variant!.id, { delta, note: note.trim() }),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ['products'] });
			toast.success(ms.updated);
			open = false;
		},
		onError: (e) => toast.error(errorMessage(e))
	}));

	function submit(event: SubmitEvent) {
		event.preventDefault();
		if (qty > 0 && !tooLow) save.mutate();
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="sm:max-w-sm">
		<form onsubmit={submit} class="space-y-4" novalidate>
			<Dialog.Header>
				<Dialog.Title>{ms.title}</Dialog.Title>
				<Dialog.Description>
					{ms.summary(
						variant?.label || m.productForm.variant,
						variant?.stockOnHand ?? 0,
						variant?.stockReserved ?? 0
					)}
				</Dialog.Description>
			</Dialog.Header>

			<div class="grid grid-cols-2 gap-2" role="radiogroup" aria-label={ms.kind}>
				<Button
					type="button"
					variant={mode === 'add' ? 'default' : 'outline'}
					role="radio"
					aria-checked={mode === 'add'}
					onclick={() => (mode = 'add')}
				>
					{ms.add}
				</Button>
				<Button
					type="button"
					variant={mode === 'remove' ? 'default' : 'outline'}
					role="radio"
					aria-checked={mode === 'remove'}
					onclick={() => (mode = 'remove')}
				>
					{ms.remove}
				</Button>
			</div>

			<div class="space-y-1.5">
				<Label for="stock-amount">{ms.amount}</Label>
				<Input
					id="stock-amount"
					type="number"
					inputmode="numeric"
					min={1}
					bind:value={amount}
					class="font-mono"
					aria-invalid={tooLow}
					aria-describedby="stock-after"
				/>
				<p id="stock-after" class="text-xs {tooLow ? 'text-destructive' : 'text-muted-foreground'}">
					{#if tooLow}
						{ms.tooLow(variant?.stockReserved ?? 0)}
					{:else}
						{ms.after} <span class="font-mono">{after}</span>.
					{/if}
				</p>
			</div>

			<div class="space-y-1.5">
				<Label for="stock-note">{ms.note}</Label>
				<Input id="stock-note" bind:value={note} maxlength={200} placeholder={ms.notePlaceholder} />
			</div>

			<Dialog.Footer>
				<Button type="button" variant="outline" onclick={() => (open = false)}>
					{m.common.cancel}
				</Button>
				<Button type="submit" disabled={qty < 1 || tooLow || save.isPending}>
					{save.isPending ? m.common.saving : m.common.save}
				</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>
