<script lang="ts">
	import { tick } from 'svelte';
	import { useQueryClient } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import type { OrderNumberFormat } from '@sa-ecommerce/api';
	import * as Dialog from '@sa-ecommerce/ui/components/ui/dialog/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { Label } from '@sa-ecommerce/ui/components/ui/label/index.js';
	import { api, errorMessage } from '@sa-ecommerce/ui/api.js';
	import {
		ORDER_TOKENS,
		orderFormatProblem,
		orderPrefixValid,
		RANDOM_LENGTHS,
		randomSample,
		renderOrderNumber
	} from '#lib/numbering.js';
	import { nativeSelect, todayJakarta } from '#lib/stock.js';
	import { t } from '#lib/i18n/locale.svelte.js';

	interface Props {
		open: boolean;
		editing: OrderNumberFormat | null;
	}

	let { open = $bindable(), editing }: Props = $props();

	const queryClient = useQueryClient();
	const m = $derived(t());
	const mn = $derived(m.numbering);

	let prefix = $state('');
	let format = $state('');
	let length = $state(5);
	let busy = $state(false);
	let formatInput = $state<HTMLInputElement | null>(null);

	$effect(() => {
		if (!open || !editing) return;
		prefix = editing.prefix;
		format = editing.format;
		length = editing.random_length;
	});

	// Order numbers are always in capitals.
	const value = $derived({
		prefix: prefix.trim().toUpperCase(),
		format: format.trim().toUpperCase(),
		random_length: length
	});
	const prefixBad = $derived(!orderPrefixValid(value.prefix));
	const problem = $derived(orderFormatProblem(value));
	const valid = $derived(!prefixBad && !problem);

	async function insert(token: string) {
		const from = formatInput?.selectionStart ?? format.length;
		const to = formatInput?.selectionEnd ?? from;
		format = format.slice(0, from) + token + format.slice(to);
		await tick();
		formatInput?.focus();
		formatInput?.setSelectionRange(from + token.length, from + token.length);
	}

	async function save(e: SubmitEvent) {
		e.preventDefault();
		if (!valid) return;
		busy = true;
		try {
			await api.admin.settings.saveOrderNumber(value);
			toast.success(mn.saved);
			await queryClient.invalidateQueries({ queryKey: ['settings', 'order-number'] });
			open = false;
		} catch (err) {
			toast.error(errorMessage(err));
		} finally {
			busy = false;
		}
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
		<Dialog.Header>
			<Dialog.Title>{mn.edit}: {mn.onlineOrder}</Dialog.Title>
			<Dialog.Description>{mn.orderNote}</Dialog.Description>
		</Dialog.Header>
		<form class="space-y-4" onsubmit={save} novalidate>
			<div class="rounded-lg border bg-muted/40 px-4 py-3" aria-live="polite">
				<p class="text-xs text-muted-foreground">{mn.preview}</p>
				<p class="mt-0.5 font-mono text-lg font-semibold break-all">
					{valid ? renderOrderNumber(value, todayJakarta()) : '–'}
				</p>
			</div>

			<div class="grid items-start gap-4 sm:grid-cols-2">
				<div class="space-y-1.5">
					<Label for="on-prefix">{mn.prefix}</Label>
					<Input
						id="on-prefix"
						bind:value={prefix}
						maxlength={15}
						class="font-mono uppercase"
						autocomplete="off"
						aria-invalid={prefixBad}
						aria-describedby={prefixBad ? 'on-prefix-note' : undefined}
					/>
					{#if prefixBad}
						<p id="on-prefix-note" class="text-xs text-destructive">{mn.orderProblems.prefix}</p>
					{/if}
				</div>
				<div class="space-y-1.5">
					<Label for="on-length">{mn.randomLength}</Label>
					<select id="on-length" bind:value={length} class="{nativeSelect} w-full">
						{#each RANDOM_LENGTHS as n (n)}
							<option value={n}>{mn.characters(n, randomSample(n))}</option>
						{/each}
					</select>
				</div>
			</div>

			<div class="space-y-1.5">
				<Label for="on-format">{mn.format}</Label>
				<Input
					id="on-format"
					bind:ref={formatInput}
					bind:value={format}
					maxlength={60}
					class="font-mono uppercase"
					autocomplete="off"
					spellcheck={false}
					aria-invalid={!!problem}
					aria-describedby={problem ? 'on-format-note' : undefined}
				/>
				<div class="flex flex-wrap gap-1.5 pt-1" role="group" aria-label={mn.insert}>
					{#each ORDER_TOKENS as token (token)}
						<Button
							type="button"
							variant="outline"
							size="sm"
							class="font-mono text-xs"
							title="{mn.insert}: {mn.tokens[token]}"
							aria-label="{mn.insert}: {mn.tokens[token]}"
							onclick={() => insert(token)}
						>
							{token}
						</Button>
					{/each}
				</div>
				{#if problem}
					<p id="on-format-note" class="text-xs text-destructive">{mn.orderProblems[problem]}</p>
				{/if}
			</div>

			<Dialog.Footer>
				<Button type="button" variant="outline" onclick={() => (open = false)}>
					{m.common.cancel}
				</Button>
				<Button type="submit" disabled={busy || !valid}>
					{busy ? m.common.saving : m.common.save}
				</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>
