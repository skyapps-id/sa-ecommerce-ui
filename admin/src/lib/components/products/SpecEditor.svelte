<script lang="ts">
	import ArrowDownIcon from '@lucide/svelte/icons/arrow-down';
	import ArrowUpIcon from '@lucide/svelte/icons/arrow-up';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import Trash2Icon from '@lucide/svelte/icons/trash-2';
	import { tick } from 'svelte';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { Label } from '@sa-ecommerce/ui/components/ui/label/index.js';
	import { t } from '#lib/i18n/locale.svelte.js';
	import HighlightToggle from './HighlightToggle.svelte';
	import { MAX_SPECS, emptySpec, highlightsFull, moveSpec, type SpecRow } from '#lib/specs.js';

	interface Props {
		rows: SpecRow[];
		/** By server path, such as "specs[2].name". */
		errors: Record<string, string>;
	}

	let { rows = $bindable(), errors }: Props = $props();

	const m = $derived(t().specs);
	const full = $derived(highlightsFull(rows));
	const columns = $derived([m.name, m.value, m.nameEn, m.valueEn]);
	const grid = 'lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)_minmax(0,2fr)_minmax(0,3fr)_8.5rem]';

	async function add() {
		rows = [...rows, emptySpec()];
		await tick();
		document.getElementById(`spec-name-${rows.length - 1}`)?.focus();
	}

	/** Enter goes to the next value instead of saving the product. */
	function next(e: KeyboardEvent, id: string, i: number) {
		if (e.key !== 'Enter') return;
		e.preventDefault();
		document.getElementById(`${id}-${i + 1}`)?.focus();
	}
</script>

{#if rows.length}
	<div class="space-y-3 lg:space-y-2">
		<div
			class="hidden gap-2 text-sm font-medium text-muted-foreground lg:grid {grid}"
			aria-hidden="true"
		>
			{#each columns as c (c)}<span>{c}</span>{/each}
		</div>
		{#each rows as row, i (i)}
			<div
				role="group"
				aria-label={row.name || m.row(i + 1)}
				class="grid grid-cols-2 items-start gap-2 rounded-lg border p-3 lg:rounded-none lg:border-0 lg:p-0 {grid}"
			>
				<div class="space-y-1.5">
					<Label for="spec-name-{i}" class="lg:sr-only">{m.name}</Label>
					<Input
						id="spec-name-{i}"
						bind:value={row.name}
						maxlength={60}
						placeholder={m.namePlaceholder}
						aria-invalid={!!errors[`specs[${i}].name`]}
						onkeydown={(e) => next(e, 'spec-name', i)}
					/>
					{@render error(`specs[${i}].name`)}
				</div>
				<div class="space-y-1.5">
					<Label for="spec-value-{i}" class="lg:sr-only">{m.value}</Label>
					<Input
						id="spec-value-{i}"
						bind:value={row.value}
						maxlength={500}
						placeholder={row.name ? '' : m.valuePlaceholder}
						aria-invalid={!!errors[`specs[${i}].value`]}
						onkeydown={(e) => next(e, 'spec-value', i)}
					/>
					{@render error(`specs[${i}].value`)}
				</div>
				<div class="space-y-1.5">
					<Label for="spec-name-en-{i}" class="lg:sr-only">{m.nameEn}</Label>
					<Input
						id="spec-name-en-{i}"
						lang="en"
						bind:value={row.nameEn}
						maxlength={60}
						placeholder={row.name}
						onkeydown={(e) => next(e, 'spec-name-en', i)}
					/>
				</div>
				<div class="space-y-1.5">
					<Label for="spec-value-en-{i}" class="lg:sr-only">{m.valueEn}</Label>
					<Input
						id="spec-value-en-{i}"
						lang="en"
						bind:value={row.valueEn}
						maxlength={500}
						placeholder={row.value}
						onkeydown={(e) => next(e, 'spec-value-en', i)}
					/>
				</div>
				<div class="col-span-2 flex h-9 items-center justify-end lg:col-span-1">
					<HighlightToggle bind:pressed={row.highlight} {full} name={row.name || String(i + 1)} />
					<Button
						type="button"
						variant="ghost"
						size="icon-sm"
						class="text-muted-foreground"
						disabled={i === 0}
						aria-label={m.up(row.name || String(i + 1))}
						onclick={() => (rows = moveSpec(rows, i, -1))}
					>
						<ArrowUpIcon aria-hidden="true" />
					</Button>
					<Button
						type="button"
						variant="ghost"
						size="icon-sm"
						class="text-muted-foreground"
						disabled={i === rows.length - 1}
						aria-label={m.down(row.name || String(i + 1))}
						onclick={() => (rows = moveSpec(rows, i, 1))}
					>
						<ArrowDownIcon aria-hidden="true" />
					</Button>
					<Button
						type="button"
						variant="ghost"
						size="icon-sm"
						class="text-destructive hover:text-destructive"
						aria-label={m.remove(row.name || String(i + 1))}
						onclick={() => (rows = rows.filter((_, j) => j !== i))}
					>
						<Trash2Icon aria-hidden="true" />
					</Button>
				</div>
			</div>
		{/each}
	</div>
{/if}
<div class="flex flex-wrap items-center gap-3">
	{#if rows.length < MAX_SPECS}
		<Button type="button" variant="outline" size="sm" onclick={add}>
			<PlusIcon aria-hidden="true" />
			{m.add}
		</Button>
	{/if}
	<p class="text-xs text-muted-foreground">{m.help} {m.highlightHelp}</p>
</div>
{@render error('specs')}

{#snippet error(key: string)}
	{#if errors[key]}<p class="text-xs text-destructive">{errors[key]}</p>{/if}
{/snippet}
