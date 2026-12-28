<script lang="ts">
	import MoonIcon from '@lucide/svelte/icons/moon';
	import SunIcon from '@lucide/svelte/icons/sun';
	import { mode, toggleMode } from 'mode-watcher';
	import { Button } from '#lib/components/ui/button/index.js';

	const label = $derived(mode.current === 'dark' ? 'Ganti ke tema terang' : 'Ganti ke tema gelap');
</script>

<Button variant="ghost" size="icon" onclick={toggleMode} aria-label={label} title={label}>
	{#if mode.current === 'dark'}
		<SunIcon aria-hidden="true" />
	{:else}
		<MoonIcon aria-hidden="true" />
	{/if}
</Button>
