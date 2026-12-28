<script lang="ts">
	import { createMutation, useQueryClient } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import { api, errorMessage } from '#lib/api.js';
	import type { StockTarget } from '#lib/products.js';

	interface Props {
		open: boolean;
		variant: StockTarget | null;
	}

	let { open = $bindable(), variant }: Props = $props();

	const queryClient = useQueryClient();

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
			toast.success('Stok diperbarui.');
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
				<Dialog.Title>Atur stok</Dialog.Title>
				<Dialog.Description>
					{variant?.label || 'Varian'}: stok {variant?.stockOnHand ?? 0}, dipesan
					{variant?.stockReserved ?? 0}.
				</Dialog.Description>
			</Dialog.Header>

			<div class="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Jenis perubahan">
				<Button
					type="button"
					variant={mode === 'add' ? 'default' : 'outline'}
					role="radio"
					aria-checked={mode === 'add'}
					onclick={() => (mode = 'add')}
				>
					Tambah
				</Button>
				<Button
					type="button"
					variant={mode === 'remove' ? 'default' : 'outline'}
					role="radio"
					aria-checked={mode === 'remove'}
					onclick={() => (mode = 'remove')}
				>
					Kurangi
				</Button>
			</div>

			<div class="space-y-1.5">
				<Label for="stock-amount">Jumlah</Label>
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
						Stok tidak boleh kurang dari yang sedang dipesan ({variant?.stockReserved}).
					{:else}
						Stok menjadi <span class="font-mono">{after}</span>.
					{/if}
				</p>
			</div>

			<div class="space-y-1.5">
				<Label for="stock-note">Catatan</Label>
				<Input
					id="stock-note"
					bind:value={note}
					maxlength={200}
					placeholder="Mis. barang masuk, rusak, stock opname"
				/>
			</div>

			<Dialog.Footer>
				<Button type="button" variant="outline" onclick={() => (open = false)}>Batal</Button>
				<Button type="submit" disabled={qty < 1 || tooLow || save.isPending}>
					{save.isPending ? 'Menyimpan…' : 'Simpan'}
				</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>
