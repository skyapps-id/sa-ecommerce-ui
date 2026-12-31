<script lang="ts">
	import MoonIcon from '@lucide/svelte/icons/moon';
	import SunIcon from '@lucide/svelte/icons/sun';
	import { mode, toggleMode } from 'mode-watcher';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { t } from '#lib/i18n/locale.svelte.js';

	const label = $derived(mode.current === 'dark' ? t().layout.toLight : t().layout.toDark);
</script>

<Button variant="ghost" size="icon" onclick={toggleMode} aria-label={label} title={label}>
	{#if mode.current === 'dark'}
		<SunIcon aria-hidden="true" />
	{:else}
		<MoonIcon aria-hidden="true" />
	{/if}
</Button>
