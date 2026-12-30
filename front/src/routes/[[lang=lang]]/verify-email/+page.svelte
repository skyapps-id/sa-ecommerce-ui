<script lang="ts">
	import Link2OffIcon from '@lucide/svelte/icons/link-2-off';
	import MailCheckIcon from '@lucide/svelte/icons/mail-check';
	import Seo from '#lib/components/Seo.svelte';
	import AuthResult from '#lib/components/form/AuthResult.svelte';
	import { href, t } from '#lib/i18n/page.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const m = $derived(t().auth);
</script>

<Seo title={m.verifyTitle} noindex />

<div class="mx-auto max-w-md px-4 py-10 sm:px-6">
	<AuthResult
		icon={data.verified ? MailCheckIcon : Link2OffIcon}
		problem={!data.verified}
		title={data.verified ? m.verifyDoneTitle : m.linkInvalidTitle}
		text={data.verified ? m.verifyDone : m.verifyInvalid}
		action={{ label: m.toAccount, href: href('/account') }}
	/>
</div>
