<script lang="ts">
	import DiscountLabel from '#lib/components/promo/DiscountLabel.svelte';
	import { untrack } from 'svelte';
	import { enhance } from '$app/forms';
	import {
		isPositiveMoney,
		promotionLine,
		type CartItem,
		type CheckoutDestination,
		type CheckoutGroup,
		type CheckoutQuote,
		type PickupInfo,
		type ShippingOption
	} from '@sa-ecommerce/api';
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import Bike from '@lucide/svelte/icons/bike';
	import Clock from '@lucide/svelte/icons/clock';
	import ImageIcon from '@lucide/svelte/icons/image';
	import LoaderCircle from '@lucide/svelte/icons/loader-circle';
	import Mail from '@lucide/svelte/icons/mail';
	import LockKeyhole from '@lucide/svelte/icons/lock-keyhole';
	import MapPin from '@lucide/svelte/icons/map-pin';
	import Package from '@lucide/svelte/icons/package';
	import Store from '@lucide/svelte/icons/store';
	import Truck from '@lucide/svelte/icons/truck';
	import TriangleAlert from '@lucide/svelte/icons/triangle-alert';
	import Seo from '#lib/components/Seo.svelte';
	import MapPicker from '#lib/components/address/MapPicker.svelte';
	import RegionPicker from '#lib/components/address/RegionPicker.svelte';
	import FormAlert from '#lib/components/form/FormAlert.svelte';
	import FormField from '#lib/components/form/FormField.svelte';
	import VoucherBox from '#lib/components/promo/VoucherBox.svelte';
	import PaymentMethods from '#lib/components/order/PaymentMethods.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import {
		branchLabel,
		canCollect,
		chosenOf,
		keyOf,
		optionsOf,
		picksOf,
		pricedBy,
		shipmentsOf,
		type Picks
	} from '#lib/checkout.js';
	import { addressLines, needsPin } from '#lib/address.js';
	import { fieldText, loginHref } from '#lib/forms.js';
	import { formatRupiah } from '#lib/format.js';
	import { codesOf, savingOf } from '#lib/promotions.js';
	import { currentLocale, href, t } from '#lib/i18n/page.js';
	import { page } from '$app/state';
	import { COD, payable, payChoices } from '#lib/order.js';
	import { cn } from '#lib/utils.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const m = $derived(t().checkout);
	const am = $derived(t().addresses);
	const em = $derived(t().auth.errors);

	// What was typed before a failed attempt (without JavaScript the page reloads).
	const start = untrack(() => form?.values ?? {});
	const initial = untrack(() => data);

	let contactName = $state(initial.contact.name || start.contact_name || '');
	let contactPhone = $state(start.phone || initial.contact.phone);
	let receive = $state<'deliver' | 'pickup'>(start.mode === 'pickup' ? 'pickup' : 'deliver');
	let addressChoice = $state(
		start.mode === 'new' ? 'new' : start.address_id || initial.firstAddressId || 'new'
	);
	let sameRecipient = $state(!start.recipient_name);
	let regionCode = $state(start.region_code ?? '');
	let postalCode = $state(start.postal_code ?? '');
	let latitude = $state(start.latitude ?? '');
	let longitude = $state(start.longitude ?? '');
	let mapCenter = $state<[number, number] | null>(null);
	let picks = $state<Picks>(picksOf(shipmentsOf(start.shipments)));

	let voucherCodes = $state(codesOf(start.voucher_codes));
	let method = $state(start.payment_method || initial.methods[0]?.code || '');

	// An account without a phone number borrows the one of the chosen address.
	const addressPhone = $derived(
		(data.addresses.find((a) => a.id === addressChoice) ?? data.addresses[0])?.phone ?? ''
	);
	const phone = $derived(contactPhone || addressPhone);
	const mode = $derived(
		receive === 'pickup' ? 'pickup' : addressChoice === 'new' ? 'new' : 'saved'
	);

	// The latest quote, and the destination it was for.
	let quote = $state<CheckoutQuote | null>(initial.quote);
	let quoteFor = $state(initial.firstAddressId ? `saved:${initial.firstAddressId}` : 'pickup');
	// "updating": only prices may still move, so the options stay on screen.
	let quoteState = $state<'ready' | 'loading' | 'updating' | 'error'>(
		initial.quote ? 'ready' : 'error'
	);
	// Known from an earlier quote, so the choice survives a failed one.
	let collectable = $state(canCollect(initial.quote?.groups ?? []));

	const isVillage = (code: string) => code.split('.').length === 4;
	/** The destination the options must be for; '' while the address is incomplete. */
	const destination = $derived.by(() => {
		if (receive === 'pickup') return 'pickup';
		if (addressChoice !== 'new') return `saved:${addressChoice}`;
		if (!isVillage(regionCode)) return '';
		return `new:${regionCode}:${/^\d{5}$/.test(postalCode) ? postalCode : ''}:${latitude},${longitude}`;
	});

	let seq = 0;
	/** Prices the cart for a destination ('' and pickup have no address); false when that failed. */
	async function requote(key: string, quiet = false): Promise<boolean> {
		const mine = ++seq;
		quoteFor = key;
		quoteState = quiet ? 'updating' : 'loading';
		const dest: CheckoutDestination = key.startsWith('saved:')
			? { address_id: key.slice('saved:'.length) }
			: !key || key === 'pickup'
				? {}
				: {
						address: {
							recipient_name: contactName,
							phone,
							address_line: '-',
							region_code: regionCode,
							postal_code: /^\d{5}$/.test(postalCode) ? postalCode : undefined,
							latitude: latitude && longitude ? Number(latitude) : null,
							longitude: latitude && longitude ? Number(longitude) : null
						}
					};
		try {
			const r = await fetch(`/api/checkout/quote?locale=${currentLocale()}`, {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({
					...dest,
					voucher_codes: voucherCodes,
					shipments: shipmentsOf(shipments)
				})
			});
			if (mine !== seq) return false;
			if (!r.ok) {
				const body = (await r.json().catch(() => ({}))) as { code?: string };
				// The cart changed under us: the cart page explains what.
				if (body.code === 'CART_EMPTY' || body.code === 'CART_NOT_READY') {
					window.location.assign(href('/cart'));
					return false;
				}
				quoteState = 'error';
				return false;
			}
			const q = (await r.json()) as CheckoutQuote;
			if (mine !== seq) return false;
			quote = q;
			quoteState = 'ready';
			if (canCollect(q.groups)) collectable = true;
			return true;
		} catch {
			if (mine === seq) quoteState = 'error';
			return false;
		}
	}

	/** Prices what is on screen again. */
	const reprice = () => requote(destination);

	async function setVouchers(next: string[]): Promise<boolean> {
		const before = voucherCodes;
		voucherCodes = next;
		const ok = await reprice();
		if (!ok) voucherCodes = before;
		return ok;
	}
	// After an attempt without JavaScript: the first quote knew no codes.
	$effect(() => {
		if (untrack(() => voucherCodes.length > 0)) untrack(() => void reprice());
	});

	$effect(() => {
		const key = destination;
		if (key === '') return;
		if (untrack(() => key === quoteFor && quoteState !== 'error')) return;
		untrack(() => requote(key));
	});

	/** The parcels: one per branch that ships, nearly always one. */
	const groups = $derived(quote?.groups ?? []);
	const several = $derived(groups.length > 1);
	const branches = $derived(groups.map((g) => g.branch));
	/** The store has branches at all: only then does it matter which one ships. */
	const branched = $derived(data.cart.groups.length > 0);
	const quoted = $derived(
		destination !== '' &&
			destination === quoteFor &&
			(quoteState === 'ready' || quoteState === 'updating')
	);
	const options = $derived(groups.map((g) => (quoted ? optionsOf(g, receive, several) : [])));
	const chosen = $derived(groups.map((g, i) => chosenOf(g, options[i], picks)));
	/** Set once every parcel has a delivery; its price is the whole checkout's. */
	const selected = $derived(pricedBy(chosen));
	const shipments = $derived(
		JSON.stringify(
			groups.flatMap((g, i) => {
				const o = chosen[i];
				return o
					? [{ branch_id: g.branch.id, courier_code: o.courier_code, service_code: o.service_code }]
					: [];
			})
		)
	);

	function pickOption(g: CheckoutGroup, o: ShippingOption) {
		picks = { ...picks, [g.branch.id]: keyOf(o) };
		// Each option knows its price beside the others as they were: ask again.
		if (several) void requote(destination, true);
	}

	const linesOf = (g: CheckoutGroup) =>
		data.cart.items.filter((i) => g.lines.some((l) => l.variant_id === i.variant_id));
	const pieces = (g: CheckoutGroup) => g.lines.reduce((n, l) => n + l.quantity, 0);

	const subtotal = $derived(quote?.subtotal ?? data.cart.subtotal);
	const pricing = $derived(selected?.pricing ?? quote?.pricing ?? null);
	const total = $derived(pricing?.total ?? subtotal);
	const free = $derived(!!selected && total === '0');
	/** Paying the driver: only for a delivery the store brings itself, up to its limit. */
	const choices = $derived(payChoices(data.methods, !!selected?.cod, t().orders.cod.choice));
	// Another delivery may not take cash: fall back to the first way that is left.
	const payWith = $derived(
		choices.some((c) => c.code === method && payable(c, total))
			? method
			: (choices.find((c) => payable(c, total))?.code ?? '')
	);
	const byTransfer = $derived(
		!free && choices.some((c) => c.code === payWith && c.kind === 'transfer')
	);
	const atTheDoor = $derived(payWith === COD && !free);

	// Errors from the last attempt.
	const failure = $derived(form && 'code' in form ? form : null);
	/** The total moved while the shopper was here; it is shown again to confirm. */
	const priceChanged = $derived(failure?.code === 'PRICE_CHANGED');
	const usedUp = $derived(failure?.code === 'PROMOTION_USED_UP');
	const alertCode = $derived(
		failure?.code && !priceChanged && !usedUp && failure.code !== 'VALIDATION_FAILED'
			? failure.code
			: undefined
	);
	const err = (field: string) => {
		const reason = failure?.errors?.[field];
		return reason ? fieldText(field, reason, em) : undefined;
	};

	/** Only an account with no number anywhere is asked for one. */
	const askPhone = $derived(
		data.signedIn && ((!data.contact.phone && !addressPhone) || !!failure?.errors?.phone)
	);
	const step = $derived(data.signedIn ? 0 : 1);

	let placing = $state(false);
	const waiting = $derived(placing || quoteState === 'loading' || quoteState === 'updating');
	let chooseError = $state(false);
</script>

<Seo title={m.title} noindex />

<div class="mx-auto max-w-6xl px-4 py-6 max-lg:pb-40 sm:px-6 sm:py-8">
	<Button href={href('/cart')} variant="ghost" size="sm" class="-ml-2 text-muted-foreground">
		<ArrowLeft aria-hidden="true" />{m.backToCart}
	</Button>
	<h1 class="mt-2 text-2xl font-bold">{m.title}</h1>

	<form
		id="checkout"
		method="post"
		action="?/place"
		class="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start"
		{@attach enhance(({ cancel }) => {
			if (!selected) {
				chooseError = true;
				cancel();
				return;
			}
			chooseError = false;
			placing = true;
			return async ({ result, update }) => {
				// The payment page is on another site: leave with a full load.
				if (result.type === 'redirect') {
					window.location.assign(result.location);
					return;
				}
				placing = false;
				await update({ reset: false });
				const code = result.type === 'failure' ? result.data?.code : undefined;
				if (
					code === 'PRICE_CHANGED' ||
					code === 'PROMOTION_USED_UP' ||
					code === 'BRANCH_CHANGED' ||
					code === 'SHIPPING_UNAVAILABLE'
				) {
					await reprice();
				}
			};
		})}
	>
		<input type="hidden" name="idempotency_key" value={data.idempotencyKey} />
		<input type="hidden" name="mode" value={mode} />
		<input type="hidden" name="shipments" value={selected ? shipments : ''} />
		<input type="hidden" name="expected_total" value={total} />
		<input type="hidden" name="voucher_codes" value={voucherCodes.join(',')} />
		{#if mode === 'saved'}<input type="hidden" name="address_id" value={addressChoice} />{/if}

		<div class="min-w-0 space-y-4">
			{#if priceChanged || usedUp}
				<p
					role="alert"
					class="flex items-start gap-2 rounded-lg bg-promo/10 px-4 py-3 text-sm text-promo"
				>
					<TriangleAlert class="mt-0.5 size-4 shrink-0" aria-hidden="true" />
					{usedUp
						? t().vouchers.usedUp
						: m.priceChanged(formatRupiah(failure?.errors?.total ?? total))}
				</p>
			{/if}
			<FormAlert code={alertCode} />

			<!-- Contact: an account's order goes to the account, a guest is asked as step 1 -->
			{#if data.signedIn}
				<section
					class="flex gap-3 rounded-xl border bg-card p-4 sm:px-6"
					aria-label={m.contactTitle}
				>
					<input type="hidden" name="contact_name" value={data.contact.name} />
					<input type="hidden" name="email" value={data.contact.email} />
					<Mail class="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
					<div class="min-w-0 flex-1 text-sm">
						<p class="text-muted-foreground">{m.contactSentTo}</p>
						<p class="font-medium wrap-break-word">{data.contact.email}</p>
						<!-- A saved address already shows a name and number. -->
						{#if mode !== 'saved' && !askPhone}
							<p class="wrap-break-word">{data.contact.name} · {phone}</p>
						{/if}
						{#if askPhone}
							<div class="mt-3 max-w-sm">{@render phoneField()}</div>
						{:else}
							<input type="hidden" name="phone" value={phone} />
						{/if}
					</div>
				</section>
			{:else}
				<section class="rounded-xl border bg-card p-4 sm:p-6" aria-labelledby="sec-contact">
					{@render heading('sec-contact', 1, m.contactTitle, m.contactHelp)}
					<p class="mt-3 text-sm text-muted-foreground">
						{m.haveAccount}
						<a
							href={loginHref(new URL(page.url.href), currentLocale())}
							class="font-medium text-primary underline-offset-4 hover:underline"
						>
							{m.signIn}
						</a>
						{m.guestNote}
					</p>
					<div class="mt-4 grid gap-4 *:min-w-0 sm:grid-cols-2">
						<div class="sm:col-span-2">
							<FormField
								id="co-name"
								name="contact_name"
								label={m.contactName}
								bind:value={contactName}
								autocomplete="name"
								maxlength={100}
								required
								error={err('contact_name')}
							/>
						</div>
						<FormField
							id="co-email"
							name="email"
							type="email"
							label={m.email}
							value={start.email}
							autocomplete="email"
							maxlength={254}
							required
							error={err('email')}
						/>
						{@render phoneField()}
					</div>
				</section>
			{/if}

			<!-- How to receive, and where -->
			<section class="rounded-xl border bg-card p-4 sm:p-6" aria-labelledby="sec-delivery">
				{@render heading('sec-delivery', step + 1, m.deliveryTitle)}

				{#if collectable}
					<div class="mt-4 grid grid-cols-2 gap-3" role="radiogroup" aria-labelledby="sec-delivery">
						{@render receiveCard('deliver', Truck, m.deliver, m.deliverHelp)}
						{@render receiveCard('pickup', Store, m.pickup, m.pickupHelp)}
					</div>
				{/if}

				{#if receive === 'pickup'}
					<div class="mt-4 space-y-4" aria-live="polite" aria-busy={quoteState === 'loading'}>
						{#if !quoted}
							{@render quoteStatus()}
						{:else if !canCollect(groups)}
							<p class="rounded-lg bg-muted/60 p-4 text-sm text-muted-foreground">
								{m.pickupUnavailable}
							</p>
						{:else if several}
							<p class="text-sm text-muted-foreground">{m.collectSeveral(groups.length)}</p>
							{#each groups as g (g.branch.id)}
								<div class="rounded-xl border">
									{@render parcelHead(g, m.pickupAt(branchLabel(g.branch, branches)))}
									<div class="p-4">
										{#if g.pickup}{@render collectAt(g.pickup)}{/if}
									</div>
								</div>
							{/each}
						{:else}
							{#each groups as g (g.branch.id)}
								{#if g.pickup}{@render collectAt(g.pickup)}{/if}
							{/each}
						{/if}
					</div>
				{:else}
					<h3 class="mt-5 text-sm font-semibold">{m.addressTitle}</h3>
					{#if data.addresses.length > 0}
						<div class="mt-3 space-y-2" role="radiogroup" aria-label={m.addressTitle}>
							{#each data.addresses as a (a.id)}
								{#if needsPin(a)}
									<div class="flex gap-3 rounded-lg border border-dashed p-3">
										<input
											type="radio"
											name="address_choice"
											value={a.id}
											disabled
											aria-describedby="pin-{a.id}"
											class="mt-1 size-4 shrink-0 accent-primary"
										/>
										<span class="min-w-0 text-sm">
											<span class="font-semibold text-muted-foreground">{a.label}</span>
											<span class="mt-0.5 block text-muted-foreground">
												{addressLines(a).join(', ')}
											</span>
											<span
												id="pin-{a.id}"
												class="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-promo"
											>
												<TriangleAlert class="size-4 shrink-0" aria-hidden="true" />
												{am.needsPin}
												<a
													href="{href('/account/addresses')}?edit={a.id}"
													class="inline-flex min-h-11 items-center font-medium text-primary underline-offset-4 hover:underline sm:min-h-0"
												>
													{am.completePin}
												</a>
											</span>
										</span>
									</div>
								{:else}
									<label
										class="flex cursor-pointer gap-3 rounded-lg border p-3 transition-colors hover:bg-muted/50 has-checked:border-primary has-checked:bg-secondary/50 has-focus-visible:ring-2 has-focus-visible:ring-ring"
									>
										<input
											type="radio"
											name="address_choice"
											value={a.id}
											bind:group={addressChoice}
											class="mt-1 size-4 shrink-0 accent-primary"
										/>
										<span class="min-w-0 text-sm">
											<span class="flex flex-wrap items-center gap-2">
												<span class="font-semibold">{a.label}</span>
												{#if a.is_default}
													<span
														class="rounded bg-primary/10 px-1.5 py-0.5 text-xs font-medium text-primary"
													>
														{am.default}
													</span>
												{/if}
											</span>
											<span class="mt-0.5 block">{a.recipient_name} · {a.phone}</span>
											<span class="mt-0.5 block text-muted-foreground">
												{addressLines(a).join(', ')}
											</span>
										</span>
									</label>
								{/if}
							{/each}
							<label
								class="flex cursor-pointer gap-3 rounded-lg border p-3 transition-colors hover:bg-muted/50 has-checked:border-primary has-checked:bg-secondary/50 has-focus-visible:ring-2 has-focus-visible:ring-ring"
							>
								<input
									type="radio"
									name="address_choice"
									value="new"
									bind:group={addressChoice}
									class="mt-1 size-4 shrink-0 accent-primary"
								/>
								<span class="text-sm">
									<span class="block font-semibold">{m.otherAddress}</span>
									<span class="block text-muted-foreground">{m.otherAddressHelp}</span>
								</span>
							</label>
						</div>
						<a
							href={href('/account/addresses')}
							class="mt-2 inline-flex min-h-11 items-center text-sm font-medium text-primary underline-offset-4 hover:underline"
						>
							{m.manageAddresses}
						</a>
					{/if}

					{#if mode === 'new'}
						{@render newAddress()}
					{/if}
				{/if}
			</section>

			<!-- Delivery options (pick-up has only one) -->
			{#if receive === 'deliver'}
				<section class="rounded-xl border bg-card p-4 sm:p-6" aria-labelledby="sec-shipping">
					{@render heading(
						'sec-shipping',
						step + 2,
						m.shippingTitle,
						several
							? m.splitHelp(groups.length)
							: branched && quoted && groups[0]
								? m.shipsFrom(branchLabel(groups[0].branch, branches))
								: undefined
					)}
					<div class="mt-4 space-y-4" aria-live="polite" aria-busy={quoteState === 'loading'}>
						{#if destination === ''}
							<p class="rounded-lg bg-muted/60 p-4 text-sm text-muted-foreground">
								{m.shippingNeedsAddress}
							</p>
						{:else if !quoted}
							{@render quoteStatus()}
						{/if}
						{#if several}
							{#each groups as g, i (g.branch.id)}
								<div class="rounded-xl border">
									{@render parcelHead(g, m.shipsFrom(branchLabel(g.branch, branches)))}
									{#if quoted}
										<div class="space-y-2 p-3 sm:p-4">
											{#if !options[i].some((o) => o.kind !== 'pickup')}
												<p class="text-sm text-muted-foreground">
													{options[i].length ? m.branchCollectOnly : m.branchNoDelivery}
												</p>
											{/if}
											{@render optionList(g, i)}
										</div>
									{/if}
								</div>
							{/each}
						{:else if quoted && !options[0]?.length}
							<p class="rounded-lg bg-muted/60 p-4 text-sm text-muted-foreground">
								{collectable ? m.shippingNone : m.shippingFailed}
							</p>
						{:else if quoted}
							{@render optionList(groups[0], 0)}
						{/if}
						{#if chooseError && !selected}
							<p role="alert" class="mt-2 text-sm text-destructive">{m.chooseShipping}</p>
						{/if}
					</div>
				</section>
			{/if}

			<!-- How to pay; without methods the gateway's own page asks -->
			{#if choices.length > 0 && !free}
				<section class="rounded-xl border bg-card p-4 sm:p-6" aria-labelledby="sec-payment">
					{@render heading('sec-payment', step + (receive === 'deliver' ? 3 : 2), m.paymentTitle)}
					<div class="mt-4">
						<PaymentMethods
							methods={choices}
							{total}
							bind:value={() => payWith, (v) => (method = v)}
							labelledby="sec-payment"
						/>
						{#if byTransfer}
							<p class="mt-3 text-note text-muted-foreground">{t().orders.transfer.codeAhead}</p>
						{/if}
						{#if err('payment_method')}
							<p role="alert" class="mt-2 text-sm text-destructive">{err('payment_method')}</p>
						{/if}
					</div>
				</section>
			{/if}

			<!-- Note -->
			<section class="rounded-xl border bg-card p-4 sm:p-6">
				<label for="co-note" class="block text-sm font-semibold">
					{m.noteTitle}
					<span class="font-normal text-muted-foreground">({t().auth.optional})</span>
				</label>
				<textarea
					id="co-note"
					name="note"
					rows="2"
					maxlength="300"
					placeholder={m.notePlaceholder}
					class="mt-2 w-full rounded-md border border-input bg-background px-3 py-2 text-base shadow-xs outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 md:text-sm"
					>{start.note ?? ''}</textarea
				>
			</section>
		</div>

		<aside class="rounded-xl border bg-card p-5 lg:sticky lg:top-24" aria-labelledby="sec-summary">
			<h2 id="sec-summary" class="text-lg font-semibold">{m.summary}</h2>
			<!-- Several parcels list their own items above. -->
			{#if !several}
				<ul class="mt-4 space-y-3">
					{#each data.cart.items as item (item.variant_id)}{@render itemRow(item)}{/each}
				</ul>
			{/if}
			<div class="mt-4">
				<VoucherBox
					codes={voucherCodes}
					choices={quote?.vouchers ?? []}
					{pricing}
					delivering={!!selected}
					onchange={setVouchers}
				/>
			</div>
			<dl class="mt-4 space-y-2 border-t pt-4 text-sm" aria-live="polite">
				<div class="flex justify-between gap-4">
					<dt class="text-muted-foreground">{m.subtotal(data.cart.item_count)}</dt>
					<dd class="tabular-nums">{formatRupiah(subtotal)}</dd>
				</div>
				{#if several && receive === 'deliver'}
					{#each groups as g, i (g.branch.id)}
						{@render shippingRow(m.shippingFrom(branchLabel(g.branch, branches)), chosen[i])}
					{/each}
				{:else}
					{@render shippingRow(m.shipping, selected)}
				{/if}
				{#each pricing?.applied ?? [] as p (p.promotion_id + p.code)}
					{#if isPositiveMoney(savingOf(p))}
						<div class="flex justify-between gap-4 text-primary">
							<dt class="min-w-0"><DiscountLabel {...promotionLine(p, currentLocale())} /></dt>
							<dd class="whitespace-nowrap tabular-nums">-{formatRupiah(savingOf(p))}</dd>
						</div>
					{/if}
				{/each}
				<div class="flex justify-between gap-4 border-t pt-3 text-base font-semibold">
					<dt>{m.total}</dt>
					<dd class="text-primary tabular-nums">{formatRupiah(total)}</dd>
				</div>
			</dl>
			{#if free}<p class="mt-2 text-sm text-primary">{t().vouchers.nothingToPay}</p>{/if}
			<Button type="submit" size="lg" class="mt-5 w-full max-lg:hidden" disabled={waiting}>
				{@render placeLabel()}
			</Button>
			{#if atTheDoor}
				<p class="mt-3 text-center text-xs text-muted-foreground">{t().orders.cod.how}</p>
			{:else if byTransfer}
				<p class="mt-3 text-center text-xs text-muted-foreground">
					{t().orders.transfer.numberAhead}
				</p>
			{:else if !free}
				<p class="mt-3 flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
					<LockKeyhole class="size-3.5" aria-hidden="true" />{m.secure}
				</p>
			{/if}
		</aside>

		<!-- Phones: the total and the button stay at the bottom of the screen. -->
		<div
			class="fixed inset-x-0 bottom-0 z-30 border-t bg-background/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur lg:hidden"
		>
			<div class="mx-auto flex max-w-6xl items-center gap-4">
				<div class="min-w-0 flex-1">
					<p class="text-xs text-muted-foreground">{m.total}</p>
					<p class="text-lg font-bold text-primary tabular-nums">{formatRupiah(total)}</p>
				</div>
				<Button type="submit" size="lg" disabled={waiting}>{@render placeLabel()}</Button>
			</div>
		</div>
	</form>
</div>

{#snippet phoneField()}
	<FormField
		id="co-phone"
		name="phone"
		type="tel"
		label={m.phone}
		bind:value={contactPhone}
		autocomplete="tel"
		inputmode="tel"
		maxlength={20}
		required
		error={err('phone')}
	/>
{/snippet}

{#snippet heading(id: string, step: number, title: string, help?: string)}
	<div class="flex items-start gap-3">
		<span
			class="grid size-7 shrink-0 place-items-center rounded-full bg-primary text-sm font-semibold text-primary-foreground"
			aria-hidden="true"
		>
			{step}
		</span>
		<div>
			<h2 {id} class="text-lg leading-7 font-semibold">{title}</h2>
			{#if help}<p class="text-sm text-muted-foreground">{help}</p>{/if}
		</div>
	</div>
{/snippet}

{#snippet receiveCard(value: 'deliver' | 'pickup', Icon: typeof Truck, title: string, help: string)}
	<label
		class="flex cursor-pointer flex-col gap-1 rounded-lg border p-3 transition-colors hover:bg-muted/50 has-checked:border-primary has-checked:bg-secondary/50 has-focus-visible:ring-2 has-focus-visible:ring-ring sm:flex-row sm:items-center sm:gap-3"
	>
		<input type="radio" name="receive" {value} bind:group={receive} class="sr-only" />
		<Icon class="size-5 shrink-0 text-primary" aria-hidden="true" />
		<span class="min-w-0">
			<span class="block text-sm font-semibold">{title}</span>
			<span class="block text-xs text-muted-foreground">{help}</span>
		</span>
	</label>
{/snippet}

<!-- Why there is nothing to choose from yet. -->
{#snippet quoteStatus()}
	{#if quoteState === 'error' && destination === quoteFor}
		<div class="flex flex-wrap items-center gap-3 rounded-lg bg-destructive/10 p-4 text-sm">
			<span class="text-destructive">{m.shippingFailed}</span>
			<Button type="button" variant="outline" size="sm" onclick={() => requote(destination)}>
				{m.retry}
			</Button>
		</div>
	{:else}
		<p class="flex items-center gap-2 p-4 text-sm text-muted-foreground">
			<LoaderCircle class="size-4 animate-spin" aria-hidden="true" />{m.shippingLoading}
		</p>
	{/if}
{/snippet}

{#snippet collectAt(p: PickupInfo)}
	<div class="rounded-lg bg-muted/60 p-4 text-sm">
		<p class="flex items-center gap-2 font-semibold">
			<Store class="size-4 text-primary" aria-hidden="true" />{p.name}
		</p>
		<p class="mt-2 flex gap-2 text-muted-foreground">
			<MapPin class="mt-0.5 size-4 shrink-0" aria-hidden="true" />{p.address}
		</p>
		{#if p.hours}
			<p class="mt-1 flex gap-2 text-muted-foreground">
				<Clock class="mt-0.5 size-4 shrink-0" aria-hidden="true" />
				<span><span class="sr-only">{m.pickupHours}: </span>{p.hours}</span>
			</p>
		{/if}
		<p class="mt-3 text-muted-foreground">{p.instructions || m.pickupNote}</p>
	</div>
{/snippet}

<!-- Which branch a parcel comes from, and what is in it. -->
{#snippet parcelHead(g: CheckoutGroup, title: string)}
	<div class="border-b p-4">
		<div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
			<h3 id="parcel-{g.branch.id}" class="flex items-center gap-2 text-sm font-semibold">
				<Package class="size-4 shrink-0 text-primary" aria-hidden="true" />{title}
			</h3>
			<p class="text-sm text-muted-foreground tabular-nums">{t().cart.items(pieces(g))}</p>
		</div>
		<ul class="mt-3 space-y-3">
			{#each linesOf(g) as item (item.variant_id)}{@render itemRow(item)}{/each}
		</ul>
	</div>
{/snippet}

{#snippet itemRow(item: CartItem)}
	<li class="flex gap-3 text-sm">
		<span class="relative block size-14 shrink-0 overflow-hidden rounded-md bg-muted">
			{#if item.image_url}
				<img src={item.image_url} alt="" loading="lazy" class="size-full object-cover" />
			{:else}
				<span class="grid size-full place-items-center">
					<ImageIcon class="size-5 text-muted-foreground/50" aria-hidden="true" />
				</span>
			{/if}
		</span>
		<span class="min-w-0 flex-1">
			<span class="line-clamp-2 font-medium">{item.product_name}</span>
			{#if item.variant_label}
				<span class="block text-muted-foreground">{item.variant_label}</span>
			{/if}
			<span class="block text-muted-foreground tabular-nums">
				{t().orders.qtyTimes(item.quantity, formatRupiah(item.price))}
			</span>
		</span>
		<span class="font-medium tabular-nums">{formatRupiah(item.line_total)}</span>
	</li>
{/snippet}

{#snippet shippingRow(label: string, o: ShippingOption | null)}
	<div class="flex justify-between gap-4">
		<dt class="text-muted-foreground">{label}</dt>
		<dd class="whitespace-nowrap tabular-nums">
			{#if !o}
				<span class="text-muted-foreground">{m.shippingPending}</span>
			{:else if o.price === '0'}
				<span class="font-medium text-primary">{m.free}</span>
			{:else}
				{formatRupiah(o.price)}
			{/if}
		</dd>
	</div>
{/snippet}

{#snippet optionList(g: CheckoutGroup, i: number)}
	<div
		class="space-y-2"
		role="radiogroup"
		aria-labelledby={several ? `parcel-${g.branch.id}` : 'sec-shipping'}
	>
		{#each options[i] as o (keyOf(o))}{@render optionCard(g, i, o)}{/each}
	</div>
{/snippet}

{#snippet optionCard(g: CheckoutGroup, i: number, o: ShippingOption)}
	<label
		class="flex cursor-pointer items-center gap-3 rounded-lg border p-3 transition-colors hover:bg-muted/50 has-checked:border-primary has-checked:bg-secondary/50 has-focus-visible:ring-2 has-focus-visible:ring-ring"
	>
		<input
			type="radio"
			name="option_{g.branch.id}"
			value={keyOf(o)}
			checked={chosen[i] === o}
			onchange={() => pickOption(g, o)}
			class="size-4 shrink-0 accent-primary"
		/>
		{#if o.kind === 'store'}
			<Bike class="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
		{:else if o.kind === 'pickup'}
			<Store class="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
		{:else}
			<Truck class="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
		{/if}
		<span class="min-w-0 flex-1 text-sm">
			<span class="block font-semibold">
				{o.kind === 'pickup'
					? m.pickup
					: o.kind === 'store'
						? o.courier_name
						: `${o.courier_name} ${o.service_name}`}
			</span>
			{#if o.kind === 'pickup'}
				<span class="block text-muted-foreground">{g.pickup?.address ?? m.pickupHelp}</span>
			{:else if o.etd}<span class="block text-muted-foreground">{m.etd(o.etd)}</span>{/if}
		</span>
		<span class="text-sm font-semibold tabular-nums">
			{o.price === '0' ? m.free : formatRupiah(o.price)}
		</span>
	</label>
{/snippet}

{#snippet newAddress()}
	<div class="mt-4 grid gap-4 *:min-w-0 sm:grid-cols-2">
		<label class="flex min-h-11 cursor-pointer items-center gap-3 text-sm sm:col-span-2">
			<input type="checkbox" bind:checked={sameRecipient} class="size-5 shrink-0 accent-primary" />
			<span>{m.sameRecipient}</span>
		</label>
		{#if !sameRecipient}
			<FormField
				id="co-recipient"
				name="recipient_name"
				label={am.recipientName}
				value={start.recipient_name}
				autocomplete="shipping name"
				maxlength={100}
				required
				error={err('recipient_name')}
			/>
			<FormField
				id="co-recipient-phone"
				name="recipient_phone"
				type="tel"
				label={am.phone}
				value={start.recipient_phone}
				autocomplete="shipping tel"
				inputmode="tel"
				maxlength={20}
				required
			/>
		{/if}
		<div class="sm:col-span-2">
			<RegionPicker
				id="co-region"
				bind:value={regionCode}
				error={err('region_code')}
				onselect={(v, city, picked) => {
					if (picked) postalCode = v.postal_code ?? '';
					if (city?.latitude != null && city.longitude != null)
						mapCenter = [city.latitude, city.longitude];
				}}
			/>
		</div>
		<div class="sm:col-span-2">
			<FormField
				id="co-line"
				name="address_line"
				label={am.addressLine}
				hint={am.addressLineHint}
				value={start.address_line}
				autocomplete="shipping street-address"
				maxlength={200}
				required
				error={err('address_line')}
			/>
		</div>
		<FormField
			id="co-postal"
			name="postal_code"
			label={am.postalCode}
			bind:value={postalCode}
			autocomplete="shipping postal-code"
			inputmode="numeric"
			pattern="[0-9]{'{'}5{'}'}"
			maxlength={5}
			error={err('postal_code')}
		/>
		<FormField
			id="co-address-note"
			name="address_note"
			label={am.note}
			value={start.address_note}
			maxlength={200}
			optional
		/>
		<div class="sm:col-span-2">
			<MapPicker
				id="co-pin"
				bind:latitude
				bind:longitude
				center={mapCenter}
				error={err('latitude') ?? err('longitude')}
			/>
		</div>
	</div>
{/snippet}

{#snippet placeLabel()}
	{#if placing}
		<LoaderCircle class="animate-spin" aria-hidden="true" />{m.placing}
	{:else}
		<Package aria-hidden="true" />{free || atTheDoor || byTransfer
			? t().vouchers.placeFree
			: m.place}
	{/if}
{/snippet}
