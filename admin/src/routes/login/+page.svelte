<script lang="ts">
	import LoginForm from '@sa-ecommerce/ui/components/account/LoginForm.svelte';
	import { adminName } from '#lib/brand.svelte.js';
	import { t } from '#lib/i18n/locale.svelte.js';

	const m = $derived(t());
</script>

<svelte:head>
	<title>{m.auth.title} · {adminName()}</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<LoginForm title={m.auth.title} subtitle={m.auth.subtitle} />
