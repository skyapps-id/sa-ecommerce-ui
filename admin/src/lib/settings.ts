import type { Component } from 'svelte';
import BookOpenIcon from '@lucide/svelte/icons/book-open';
import CloudIcon from '@lucide/svelte/icons/cloud';
import CreditCardIcon from '@lucide/svelte/icons/credit-card';
import DatabaseBackupIcon from '@lucide/svelte/icons/database-backup';
import HashIcon from '@lucide/svelte/icons/hash';
import MailIcon from '@lucide/svelte/icons/mail';
import MedalIcon from '@lucide/svelte/icons/medal';
import SearchIcon from '@lucide/svelte/icons/search';
import StoreIcon from '@lucide/svelte/icons/store';
import TruckIcon from '@lucide/svelte/icons/truck';
import ShopeeIcon from '@lucide/svelte/icons/shopping-basket';
import StorefrontIcon from '@lucide/svelte/icons/shopping-bag';
import type { Messages } from '#lib/i18n/index.js';

export interface SettingsPage {
	href: string;
	label: string;
	description: string;
	icon: Component;
}

/** Every settings page by group, for the cards on /settings and each page's title. */
export function settingsGroups(m: Messages) {
	const ms = m.settings;
	const page = (key: string, label: string, description: string, icon: Component) => ({
		href: `/settings/${key}`,
		label,
		description,
		icon
	});
	const groups: { key: keyof typeof ms.groups; pages: SettingsPage[] }[] = [
		{
			key: 'store',
			pages: [
				page('general', ms.general, ms.generalHelp, StoreIcon),
				page('seo', ms.seo, ms.seoHelp, SearchIcon),
				page('email', ms.email, m.mail.description, MailIcon)
			]
		},
		{
			key: 'sales',
			pages: [
				page('storefront', ms.storefront, m.storefront.description, StorefrontIcon),
				page('shipping', ms.shipping, m.shipping.description, TruckIcon),
				page('payments', ms.payment, m.integrations.paymentDescription, CreditCardIcon),
				page('shopee', 'Shopee', m.marketplace.settings.description, ShopeeIcon),
				page('loyalty', ms.loyalty, m.loyalty.description, MedalIcon)
			]
		},
		{
			key: 'finance',
			pages: [
				page('accounting', ms.accounting, m.accounting.settings.help, BookOpenIcon),
				page('numbering', ms.numbering, m.numbering.description, HashIcon)
			]
		},
		{
			key: 'system',
			pages: [
				page('storage', m.storage.tab, m.storage.description, CloudIcon),
				page('data', m.data.tab, m.data.description, DatabaseBackupIcon)
			]
		}
	];
	return groups;
}
