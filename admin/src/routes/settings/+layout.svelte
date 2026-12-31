<script lang="ts">
	import { page } from '$app/state';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import SubTabs from '#lib/components/layout/SubTabs.svelte';
	import { t } from '#lib/i18n/locale.svelte.js';
	import { canOpen } from '#lib/session.svelte.js';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	const m = $derived(t());
	const ms = $derived(m.settings);
	const tabs = $derived(
		[
			{ href: '/settings/general', label: ms.general, description: ms.generalHelp },
			{ href: '/settings/seo', label: ms.seo, description: ms.seoHelp },
			{ href: '/settings/shipping', label: ms.shipping, description: m.shipping.description },
			{
				href: '/settings/payments',
				label: ms.payment,
				description: m.integrations.paymentDescription
			},
			{ href: '/settings/email', label: ms.email, description: m.mail.description },
			{ href: '/settings/loyalty', label: ms.loyalty, description: m.loyalty.description },
			{
				href: '/settings/accounting',
				label: ms.accounting,
				description: m.accounting.settings.help
			},
			{ href: '/settings/numbering', label: ms.numbering, description: m.numbering.description },
			{ href: '/settings/storage', label: m.storage.tab, description: m.storage.description },
			{ href: '/settings/data', label: m.data.tab, description: m.data.description }
		].filter((tab) => canOpen(tab.href))
	);
	const current = $derived(tabs.find((tab) => tab.href === page.url.pathname));
</script>

<PageHeader title={ms.title} description={current?.description} />
<SubTabs label={ms.tabs} {tabs} />

{@render children()}
