<script lang="ts">
	import LockIcon from '@lucide/svelte/icons/lock';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { t } from '#lib/i18n/locale.svelte.js';
	import { adminName } from '#lib/brand.svelte.js';
	import { session } from '#lib/session.svelte.js';

	const m = $derived(t().access);
</script>

<svelte:head>
	<title>{m.noAccess} | {adminName()}</title>
</svelte:head>

<div class="mx-auto flex max-w-md flex-col items-center py-20 text-center">
	<span class="grid size-14 place-items-center rounded-full bg-muted text-muted-foreground">
		<LockIcon class="size-6" aria-hidden="true" />
	</span>
	<h1 class="mt-4 text-xl font-bold tracking-tight">{m.noAccess}</h1>
	<p class="mt-2 text-muted-foreground">
		{session.admin?.role ? m.noAccessText : m.noRoleText}
	</p>
	<Button variant="outline" href="/" class="mt-6">{m.home}</Button>
</div>
