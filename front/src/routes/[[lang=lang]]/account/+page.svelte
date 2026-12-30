<script lang="ts">
	import type { Component } from 'svelte';
	import BadgeCheckIcon from '@lucide/svelte/icons/badge-check';
	import ArrowRightIcon from '@lucide/svelte/icons/arrow-right';
	import ImageIcon from '@lucide/svelte/icons/image';
	import MailIcon from '@lucide/svelte/icons/mail';
	import MapPinIcon from '@lucide/svelte/icons/map-pin';
	import PencilIcon from '@lucide/svelte/icons/pencil';
	import PhoneIcon from '@lucide/svelte/icons/phone';
	import ShoppingBagIcon from '@lucide/svelte/icons/shopping-bag';
	import UserRoundIcon from '@lucide/svelte/icons/user-round';
	import { enhance } from '$app/forms';
	import Seo from '#lib/components/Seo.svelte';
	import EditProfileDialog from '#lib/components/account/EditProfileDialog.svelte';
	import MemberCard from '#lib/components/account/MemberCard.svelte';
	import TierLadder from '#lib/components/account/TierLadder.svelte';
	import FormAlert from '#lib/components/form/FormAlert.svelte';
	import OrderStatusBadge from '#lib/components/order/OrderStatusBadge.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { addressLines } from '#lib/address.js';
	import { formatDate, formatRupiah } from '#lib/format.js';
	import { currentLocale, href, t } from '#lib/i18n/page.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const m = $derived(t().account);
	const a = $derived(t().auth);
	const account = $derived(data.account);
	const locale = $derived(currentLocale());
	const initial = $derived(account.name.trim().charAt(0).toUpperCase() || '?');
	const since = $derived(
		new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : 'id-ID', {
			month: 'long',
			year: 'numeric',
			timeZone: 'Asia/Jakarta'
		}).format(new Date(account.created_at))
	);
	const loyalty = $derived(data.loyalty?.enabled ? data.loyalty : null);
	const order = $derived(data.orders?.[0]);
	const address = $derived(data.addresses?.find((x) => x.is_default) ?? data.addresses?.[0]);

	/** The whole tile is one link. */
	const tile =
		'group relative rounded-2xl border bg-card p-5 shadow-xs transition duration-200 hover:border-primary hover:shadow-md';

	let editing = $state(false);
	let saved = $state(false);
	let sending = $state(false);
</script>

<Seo title={m.title} noindex />

<header class="flex items-center gap-4">
	{#if account.avatar_url}
		<img
			src={account.avatar_url}
			alt=""
			class="size-14 shrink-0 rounded-full object-cover"
			referrerpolicy="no-referrer"
		/>
	{:else}
		<span
			class="grid size-14 shrink-0 place-items-center rounded-full bg-secondary font-heading text-xl font-semibold text-primary"
			aria-hidden="true"
		>
			{initial}
		</span>
	{/if}
	<div class="min-w-0">
		<h1 class="truncate text-2xl font-semibold">{m.greeting(account.name)}</h1>
		<p class="text-sm text-muted-foreground">{m.memberSince(since)}</p>
	</div>
</header>

<!-- Tiles of different weight: the card and the details lead, the rest supports. -->
<div class="mt-5 grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-5">
	{#if loyalty}
		<div class="grid lg:col-span-3"><MemberCard {loyalty} name={account.name} /></div>
		<div class="grid lg:col-span-2"><TierLadder {loyalty} /></div>
	{/if}

	<section
		class="rounded-2xl border bg-card p-5 shadow-xs sm:p-6 lg:col-span-3"
		aria-labelledby="profile-title"
	>
		<div class="flex items-center justify-between gap-3">
			<h2 id="profile-title" class="font-semibold">{m.profileTitle}</h2>
			<Button
				variant="outline"
				onclick={() => {
					saved = false;
					editing = true;
				}}
			>
				<PencilIcon aria-hidden="true" />{m.edit}
			</Button>
		</div>
		<div class="mt-3 empty:hidden">
			<FormAlert success={saved ? m.profileSaved : undefined} />
		</div>
		<dl class="mt-2 divide-y">
			{@render detail(UserRoundIcon, a.name, account.name)}
			{@render detail(PhoneIcon, a.phone, account.phone)}
			{@render detail(MailIcon, a.email, account.email, m.emailFixed)}
		</dl>
		<div class="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2 pl-14 text-sm">
			{#if account.email_verified}
				<p class="flex items-center gap-1.5 font-medium text-primary">
					<BadgeCheckIcon class="size-4" aria-hidden="true" />{m.emailVerified}
				</p>
			{:else if form && 'verificationSent' in form}
				<p role="status" class="text-primary">{m.verificationSent}</p>
			{:else}
				<p class="text-muted-foreground">{m.emailUnverified}</p>
				<form
					method="post"
					action="?/verify"
					{@attach enhance(() => {
						sending = true;
						return async ({ update }) => {
							await update();
							sending = false;
						};
					})}
				>
					<Button type="submit" variant="outline" size="sm" disabled={sending}>
						{sending ? a.submitting : m.sendVerification}
					</Button>
				</form>
			{/if}
			{#if form && 'verifyCode' in form}
				<div class="w-full"><FormAlert code={form.verifyCode} /></div>
			{/if}
		</div>
	</section>

	<div class="grid grid-cols-[minmax(0,1fr)] gap-4 sm:max-lg:grid-cols-2 lg:col-span-2">
		{#if data.orders}
			<section class={tile} aria-labelledby="last-order-title">
				{@render tileHead('last-order-title', m.lastOrder)}
				{#if order}
					<a
						href={href(`/account/orders/${order.order_no}`)}
						class="mt-3 flex items-center gap-3 outline-none after:absolute after:inset-0 after:rounded-2xl focus-visible:after:ring-2 focus-visible:after:ring-ring"
					>
						<span
							class="grid size-16 shrink-0 place-items-center overflow-hidden rounded-xl bg-muted text-muted-foreground"
						>
							{#if order.items[0].image_url}
								<img src={order.items[0].image_url} alt="" class="size-full object-cover" />
							{:else}<ImageIcon class="size-6" aria-hidden="true" />{/if}
						</span>
						<span class="min-w-0 text-sm">
							<span class="block truncate font-semibold">{order.items[0].product_name}</span>
							<span class="block text-muted-foreground tabular-nums">
								{formatRupiah(order.total)} · {formatDate(order.created_at, locale)}
							</span>
							<OrderStatusBadge status={order.status} class="mt-1" />
						</span>
					</a>
				{:else}
					{@render nothing(ShoppingBagIcon, t().orders.empty, '/search', t().cart.startShopping)}
				{/if}
			</section>
		{/if}
		{#if data.addresses}
			<section class={tile} aria-labelledby="main-address-title">
				{@render tileHead('main-address-title', m.mainAddress)}
				{#if address}
					<a
						href={href('/account/addresses')}
						class="mt-3 flex gap-3 text-sm outline-none after:absolute after:inset-0 after:rounded-2xl focus-visible:after:ring-2 focus-visible:after:ring-ring"
					>
						<MapPinIcon class="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
						<span class="min-w-0">
							<span class="block truncate font-semibold">
								{address.label} · {address.recipient_name}
							</span>
							<span class="line-clamp-2 text-muted-foreground">
								{addressLines(address).join(', ')}
							</span>
						</span>
					</a>
				{:else}
					{@render nothing(
						MapPinIcon,
						t().addresses.empty,
						'/account/addresses?new',
						t().addresses.add
					)}
				{/if}
			</section>
		{/if}
	</div>
</div>

<EditProfileDialog bind:open={editing} {account} onsaved={() => (saved = true)} />

{#snippet detail(Icon: Component, label: string, value: string | null, note?: string)}
	<div class="flex items-center gap-4 py-3 last:pb-0">
		<span
			class="grid size-10 shrink-0 place-items-center rounded-xl bg-secondary text-primary [&>svg]:size-5"
			aria-hidden="true"
		>
			<Icon />
		</span>
		<div class="min-w-0">
			<dt class="text-sm text-muted-foreground">{label}</dt>
			<dd class="font-semibold wrap-break-word">
				{#if value}{value}{:else}<span class="font-normal text-muted-foreground">
						{m.notSet}
					</span>{/if}
			</dd>
			{#if note}<dd class="text-xs text-muted-foreground">{note}</dd>{/if}
		</div>
	</div>
{/snippet}

{#snippet tileHead(id: string, title: string)}
	<div class="flex items-center justify-between gap-3">
		<h2 {id} class="font-semibold">{title}</h2>
		<ArrowRightIcon
			class="size-5 text-muted-foreground transition-transform duration-200 group-hover:translate-x-1 group-hover:text-primary"
			aria-hidden="true"
		/>
	</div>
{/snippet}

{#snippet nothing(Icon: Component, text: string, path: string, action: string)}
	<div class="mt-3 flex items-center gap-3 text-sm">
		<span class="text-muted-foreground [&>svg]:size-5" aria-hidden="true"><Icon /></span>
		<p class="min-w-0">
			<span class="block text-muted-foreground">{text}</span>
			<a
				href={href(path)}
				class="font-semibold text-primary outline-none after:absolute after:inset-0 after:rounded-2xl focus-visible:after:ring-2 focus-visible:after:ring-ring"
			>
				{action}
			</a>
		</p>
	</div>
{/snippet}
