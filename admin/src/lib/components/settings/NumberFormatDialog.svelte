<script lang="ts">
	import { tick } from 'svelte';
	import { useQueryClient } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import type { NumberFormat } from '@sa-ecommerce/api';
	import * as Dialog from '@sa-ecommerce/ui/components/ui/dialog/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { Label } from '@sa-ecommerce/ui/components/ui/label/index.js';
	import { api, errorMessage, fieldErrors } from '@sa-ecommerce/ui/api.js';
	import { formatProblem, prefixValid, renderNumber, RESETS, TOKENS } from '#lib/numbering.js';
	import { nativeSelect, todayJakarta } from '#lib/stock.js';
	import { t } from '#lib/i18n/locale.svelte.js';

	interface Props {
		open: boolean;
		editing: NumberFormat | null;
		/** The document's name, for the title. */
		name: string;
	}

	let { open = $bindable(), editing, name }: Props = $props();

	const queryClient = useQueryClient();
	const m = $derived(t());
	const mn = $derived(m.numbering);

	let prefix = $state('');
	let format = $state('');
	let padding = $state(5);
	let reset = $state('yearly');
	let start = $state('');
	let increment = $state('');
	/** The highest used number, when the server refused the start number. */
	let used = $state('');
	let busy = $state(false);
	let formatInput = $state<HTMLInputElement | null>(null);

	$effect(() => {
		if (!open || !editing) return;
		prefix = editing.prefix;
		format = editing.format;
		padding = editing.padding;
		reset = editing.reset_period;
		start = String(editing.start_number);
		increment = String(editing.increment_by);
		used = '';
	});

	const whole = (v: string) => (/^\d{1,9}$/.test(v.trim()) ? Number(v) : 0);
	const prefixBad = $derived(!prefixValid(prefix));
	const problem = $derived(formatProblem(format.trim(), reset));
	const startValue = $derived(whole(start));
	const incrementValue = $derived(whole(increment));
	const incrementBad = $derived(incrementValue < 1 || incrementValue > 1000);
	const valid = $derived(!prefixBad && !problem && startValue > 0 && !incrementBad);

	// The counter carries on unless the start number or the period changes.
	const nextSeq = $derived(
		editing && startValue === editing.start_number && reset === editing.reset_period
			? (editing.last_number ?? startValue - incrementValue) + incrementValue
			: startValue
	);
	const preview = $derived(
		valid
			? renderNumber(
					{ prefix: prefix.trim(), format: format.trim(), padding },
					nextSeq,
					todayJakarta()
				)
			: '–'
	);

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
		if (!editing || !valid) return;
		busy = true;
		used = '';
		try {
			await api.admin.settings.saveNumbering(editing.doc_type, {
				prefix: prefix.trim(),
				format: format.trim(),
				padding,
				start_number: startValue,
				increment_by: incrementValue,
				reset_period: reset as NumberFormat['reset_period']
			});
			toast.success(mn.saved);
			await queryClient.invalidateQueries({ queryKey: ['settings', 'numbering'] });
			open = false;
		} catch (err) {
			used = fieldErrors(err).last_used ?? '';
			toast.error(errorMessage(err));
			if (used) {
				await tick();
				document.getElementById('num-start')?.focus();
			}
		} finally {
			busy = false;
		}
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
		<Dialog.Header>
			<Dialog.Title>{mn.edit}: {name}</Dialog.Title>
			<Dialog.Description>{mn.note}</Dialog.Description>
		</Dialog.Header>
		<form class="space-y-4" onsubmit={save} novalidate>
			<div class="rounded-lg border bg-muted/40 px-4 py-3" aria-live="polite">
				<p class="text-xs text-muted-foreground">{mn.preview}</p>
				<p class="mt-0.5 font-mono text-lg font-semibold break-all">{preview}</p>
			</div>

			<div class="grid items-start gap-4 sm:grid-cols-2">
				<div class="space-y-1.5">
					<Label for="num-prefix">{mn.prefix}</Label>
					<Input
						id="num-prefix"
						bind:value={prefix}
						maxlength={15}
						class="font-mono"
						autocomplete="off"
						aria-invalid={prefixBad}
						aria-describedby={prefixBad ? 'num-prefix-note' : undefined}
					/>
					{#if prefixBad}
						<p id="num-prefix-note" class="text-xs text-destructive">{mn.problems.prefix}</p>
					{/if}
				</div>
				<div class="space-y-1.5">
					<Label for="num-padding">{mn.padding}</Label>
					<select id="num-padding" bind:value={padding} class="{nativeSelect} w-full">
						{#each { length: 9 }, i (i)}
							<option value={i + 1}>{mn.digits(i + 1, '1'.padStart(i + 1, '0'))}</option>
						{/each}
					</select>
				</div>
			</div>

			<div class="space-y-1.5">
				<Label for="num-format">{mn.format}</Label>
				<Input
					id="num-format"
					bind:ref={formatInput}
					bind:value={format}
					maxlength={60}
					class="font-mono"
					autocomplete="off"
					spellcheck={false}
					aria-invalid={!!problem}
					aria-describedby={problem ? 'num-format-note' : undefined}
				/>
				<div class="flex flex-wrap gap-1.5 pt-1" role="group" aria-label={mn.insert}>
					{#each TOKENS as token (token)}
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
					<p id="num-format-note" class="text-xs text-destructive">{mn.problems[problem]}</p>
				{/if}
			</div>

			<div class="grid grid-cols-2 items-start gap-4 sm:grid-cols-3">
				<div class="space-y-1.5 max-sm:col-span-2">
					<Label for="num-reset">{mn.reset}</Label>
					<select id="num-reset" bind:value={reset} class="{nativeSelect} w-full">
						{#each RESETS as r (r)}<option value={r}>{mn.resets[r]}</option>{/each}
					</select>
				</div>
				<div class="space-y-1.5">
					<Label for="num-start">{mn.start}</Label>
					<Input
						id="num-start"
						bind:value={start}
						oninput={() => (used = '')}
						inputmode="numeric"
						maxlength={9}
						class="text-right tabular-nums"
						aria-invalid={!startValue || !!used}
						aria-describedby="num-start-note"
					/>
				</div>
				<div class="space-y-1.5">
					<Label for="num-increment">{mn.increment}</Label>
					<Input
						id="num-increment"
						bind:value={increment}
						inputmode="numeric"
						maxlength={4}
						class="text-right tabular-nums"
						aria-invalid={incrementBad}
						aria-describedby={incrementBad ? 'num-increment-note' : undefined}
					/>
				</div>
			</div>
			<p
				id="num-start-note"
				class="text-xs {used || !startValue ? 'text-destructive' : 'text-muted-foreground'}"
			>
				{used ? mn.used(used) : startValue ? mn.startHelp : mn.problems.start}
			</p>
			{#if incrementBad}
				<p id="num-increment-note" class="text-xs text-destructive">{mn.problems.increment}</p>
			{/if}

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
