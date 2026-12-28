<script lang="ts">
	import { codeMessage } from '@sa-ecommerce/api';
	import { currentLocale } from '#lib/i18n/page.js';

	interface Props {
		/** API error code from a failed form action. */
		code?: string;
		/** Success text instead of an error. */
		success?: string;
	}

	let { code, success }: Props = $props();
</script>

{#if code}
	<p role="alert" class="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
		{codeMessage(code, currentLocale())}
	</p>
{:else if success}
	<p role="status" class="rounded-md bg-primary/10 p-3 text-sm text-primary">{success}</p>
{/if}
