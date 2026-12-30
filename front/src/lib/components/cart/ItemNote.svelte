<script lang="ts">
	import { tick, untrack } from 'svelte';
	import NotebookPen from '@lucide/svelte/icons/notebook-pen';
	import { Input } from '#lib/components/ui/input/index.js';
	import { t } from '#lib/i18n/page.js';

	/** The shopper's note for one product in the cart, saved when they leave the field. */
	let {
		variantId,
		productName,
		note,
		name
	}: {
		variantId: string;
		productName: string;
		note: string;
		/** Set inside a form, which then also sends the note as last typed. */
		name?: string;
	} = $props();

	const m = $derived(t().cart);

	let saved = $state(untrack(() => note));
	let text = $state(untrack(() => note));
	let editing = $state(false);
	let failed = $state(false);
	let input = $state<HTMLInputElement | null>(null);
	let button = $state<HTMLButtonElement | null>(null);

	async function open() {
		editing = true;
		await tick();
		input?.focus();
	}

	async function save() {
		const next = text.trim();
		text = next;
		failed = false;
		editing = false;
		if (next === saved) return;
		const before = saved;
		saved = next;
		const ok = await fetch('/api/cart/note', {
			method: 'PUT',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ variant_id: variantId, note: next })
		}).then(
			(r) => r.ok,
			() => false
		);
		if (ok || saved !== next) return;
		saved = before;
		failed = true;
		editing = true;
	}

	async function onkeydown(e: KeyboardEvent) {
		if (e.key !== 'Enter' && e.key !== 'Escape') return;
		// Enter must not submit the form around it.
		e.preventDefault();
		if (e.isComposing) return;
		if (e.key === 'Escape') text = saved;
		void save();
		await tick();
		button?.focus();
	}
</script>

{#if name}<input type="hidden" {name} value={text} />{/if}
{#if editing}
	<div>
		<Input
			bind:ref={input}
			bind:value={text}
			maxlength={200}
			placeholder={m.notePlaceholder}
			aria-label={m.noteOf(productName)}
			aria-invalid={failed || undefined}
			enterkeyhint="done"
			onblur={() => editing && save()}
			{onkeydown}
		/>
		{#if failed}<p role="alert" class="mt-1 text-sm text-destructive">{m.noteFailed}</p>{/if}
	</div>
{:else}
	<button
		bind:this={button}
		type="button"
		class="flex min-h-9 max-w-full cursor-pointer items-center gap-1.5 text-left text-sm text-muted-foreground hover:text-primary"
		aria-label={saved ? `${m.editNoteOf(productName)}: ${saved}` : m.addNoteOf(productName)}
		onclick={open}
	>
		<NotebookPen class="size-4 shrink-0" aria-hidden="true" />
		{#if saved}
			<span class="min-w-0 wrap-anywhere text-foreground">{saved}</span>
			<span class="shrink-0 font-medium text-primary">{m.editNote}</span>
		{:else}
			{m.addNote}
		{/if}
	</button>
{/if}
