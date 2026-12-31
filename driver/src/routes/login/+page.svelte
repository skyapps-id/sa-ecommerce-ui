<script lang="ts">
	import { brand } from '@sa-ecommerce/ui/brand.svelte.js';
	import LoginForm from '@sa-ecommerce/ui/components/account/LoginForm.svelte';
	import { own } from '#lib/i18n/locale.svelte.js';

	const m = $derived(own());
</script>

<svelte:head><title>{m.title}{brand.name ? ` | ${brand.name}` : ''}</title></svelte:head>

<LoginForm title={m.title} subtitle={m.subtitle} />
