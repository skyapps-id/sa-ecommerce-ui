<script lang="ts">
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { t } from '#lib/i18n/locale.svelte.js';

	interface Props {
		dirty: boolean;
		saving: boolean;
		blocked?: boolean;
		ondiscard: () => void;
	}
	let { dirty, saving, blocked = false, ondiscard }: Props = $props();
	const m = $derived(t());
</script>

<!-- Part of its card: the page may have a save bar of its own. -->
<div class="mt-5 flex flex-wrap items-center justify-end gap-2 border-t pt-4">
	{#if dirty}
		<p class="mr-auto text-sm font-medium" aria-live="polite">{m.settings.unsaved}</p>
		<Button variant="ghost" disabled={saving} onclick={ondiscard}>{m.settings.discard}</Button>
	{/if}
	<Button type="submit" disabled={saving || !dirty || blocked} class="min-w-28">
		{saving ? m.common.saving : m.common.save}
	</Button>
</div>
