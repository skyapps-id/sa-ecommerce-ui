<script lang="ts">
	import LanguagesIcon from '@lucide/svelte/icons/languages';
	import { Button } from '#lib/components/ui/button/index.js';
	import { LANGUAGE_NAME } from '#lib/i18n/index.js';
	import { locale } from '#lib/i18n/locale.svelte.js';

	const other = $derived(locale.current === 'id' ? 'en' : 'id');
</script>

<!-- Switches the admin to the other language; the choice is kept in the browser. -->
<Button
	variant="ghost"
	class="gap-1.5 px-2.5"
	onclick={() => locale.set(other)}
	lang={other}
	title={LANGUAGE_NAME[other]}
>
	<LanguagesIcon aria-hidden="true" />
	<span class="sr-only">{LANGUAGE_NAME[other]}</span>
	<span aria-hidden="true" class="text-xs font-semibold uppercase">{other}</span>
</Button>
