<script lang="ts">
	import { page } from '$app/state';
	import Seo from '#lib/components/Seo.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { href, t } from '#lib/i18n/page.js';

	const notFound = $derived(page.status === 404);
	const m = $derived(t().error);
</script>

<Seo title={notFound ? m.notFoundTitle : m.errorTitle} noindex />

<section class="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center">
	<p class="font-heading text-6xl font-bold text-primary">{page.status}</p>
	<h1 class="mt-4 text-2xl font-bold">
		{notFound ? m.notFoundTitle : m.errorTitle}
	</h1>
	<p class="mt-2 text-muted-foreground">
		{notFound ? m.notFoundText : m.errorText}
	</p>
	<Button href={href('/')} class="mt-8">{m.backHome}</Button>
</section>
