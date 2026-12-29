<script lang="ts">
	import Check from '@lucide/svelte/icons/check';
	import Copy from '@lucide/svelte/icons/copy';
	import { Button } from '#lib/components/ui/button/index.js';
	import { t } from '#lib/i18n/page.js';

	interface Props {
		value: string;
		/** What is copied, for screen readers: "Salin nomor virtual account". */
		label: string;
	}

	let { value, label }: Props = $props();

	const m = $derived(t().orders.payCode);
	let copied = $state(false);

	async function copy() {
		try {
			await navigator.clipboard.writeText(value);
			copied = true;
			setTimeout(() => (copied = false), 2000);
		} catch {
			// Clipboard refused: the value stays visible to copy by hand.
		}
	}
</script>

<Button type="button" variant="outline" size="sm" class="bg-card" aria-label={label} onclick={copy}>
	{#if copied}
		<Check class="text-primary" aria-hidden="true" />{m.copied}
	{:else}
		<Copy aria-hidden="true" />{m.copy}
	{/if}
</Button>
<span class="sr-only" aria-live="polite">{copied ? m.copied : ''}</span>
