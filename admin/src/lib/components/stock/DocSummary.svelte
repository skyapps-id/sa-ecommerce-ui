<script lang="ts">
	import type { Snippet } from 'svelte';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { t } from '#lib/i18n/locale.svelte.js';

	interface Props {
		/** The draft exists on the server, so it can be cancelled or deleted. */
		saved?: boolean;
		busy?: boolean;
		ready?: boolean;
		onsave?: () => void;
		/** Absent on a document that is no longer a draft. */
		onpost?: () => void;
		postLabel?: string;
		/** Posting needs more than saving. */
		canPost?: boolean;
		oncancel?: () => void;
		ondelete?: () => void;
		/** The buttons of a document that is no longer a draft. */
		actions?: Snippet;
		children: Snippet;
	}

	let {
		saved = false,
		busy = false,
		ready = true,
		onsave,
		onpost,
		postLabel,
		canPost = true,
		oncancel,
		ondelete,
		actions,
		children
	}: Props = $props();
	const md = $derived(t().stockDocs);
</script>

<section
	class="ml-auto w-full rounded-xl border bg-card shadow-xs md:max-w-md"
	aria-labelledby="doc-summary"
>
	<div class="space-y-3 p-4">
		<h2 id="doc-summary" class="font-semibold">{md.summary}</h2>
		{@render children()}
	</div>
	{#if onpost || actions}
		<div class="flex flex-wrap items-center justify-end gap-2 border-t p-4">
			{@render actions?.()}
			{#if onpost}
				{#if saved}
					<Button variant="ghost" disabled={busy} onclick={oncancel}>{md.cancelDoc}</Button>
					<Button
						variant="ghost"
						class="text-destructive hover:text-destructive"
						disabled={busy}
						onclick={ondelete}
					>
						{md.deleteDoc}
					</Button>
				{/if}
				{#if onsave}
					<Button variant="outline" onclick={onsave} disabled={busy || !ready}>
						{md.saveDraft}
					</Button>
				{/if}
				<Button onclick={onpost} disabled={busy || !ready || !canPost}>
					{postLabel ?? md.post}
				</Button>
			{/if}
		</div>
	{/if}
</section>
