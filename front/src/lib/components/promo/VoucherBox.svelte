<script lang="ts">
	import {
		formatRupiah,
		isPositiveMoney,
		voucherReason,
		type PromotionPricing,
		type VoucherChoice
	} from '@sa-ecommerce/api';
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import LoaderCircle from '@lucide/svelte/icons/loader-circle';
	import TicketPercentIcon from '@lucide/svelte/icons/ticket-percent';
	import XIcon from '@lucide/svelte/icons/x';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { canPick, codesOf, MAX_CODES, savingOf, togglePick } from '#lib/promotions.js';
	import { currentLocale, t } from '#lib/i18n/page.js';
	import { cn } from '#lib/utils.js';
	import PromoTicket from './PromoTicket.svelte';

	interface Props {
		codes: string[];
		choices: VoucherChoice[];
		pricing: PromotionPricing | null;
		/** A delivery is chosen, so a shipping voucher will count. */
		delivering: boolean;
		/** Prices the cart with these codes; false when that failed. */
		onchange: (codes: string[]) => Promise<boolean>;
	}

	let { codes, choices, pricing, delivering, onchange }: Props = $props();
	const m = $derived(t().vouchers);

	let typed = $state('');
	let error = $state('');
	let busy = $state(false);
	let open = $state(false);
	let draft = $state<string[]>([]);

	const usable = $derived(choices.filter(canPick).length);
	const chosen = $derived(
		codes.map((code) => {
			const applied = pricing?.applied.find((a) => a.code === code);
			const rejected = pricing?.rejected.find((r) => r.code === code);
			return {
				code,
				name: applied?.name || rejected?.name || choices.find((c) => c.code === code)?.name || code,
				saving: applied ? savingOf(applied) : '0',
				reason: rejected?.reason
					? voucherReason({ ...rejected, reason: rejected.reason }, currentLocale())
					: ''
			};
		})
	);

	async function change(next: string[]): Promise<boolean> {
		busy = true;
		const ok = await onchange(next);
		busy = false;
		if (!ok) error = m.failed;
		return ok;
	}

	async function applyTyped() {
		error = '';
		const code = codesOf(typed)[0];
		if (!code || busy) return;
		if (codes.includes(code)) {
			typed = '';
			return;
		}
		if (codes.length >= MAX_CODES) {
			error = m.tooMany;
			return;
		}
		const before = codes;
		if (!(await change([...before, code]))) return;
		const r = pricing?.rejected.find((x) => x.code === code);
		// Not for this cart: say why, and go on without it.
		if (r?.reason && r.reason !== 'needs_delivery') {
			error = voucherReason({ ...r, reason: r.reason }, currentLocale());
			busy = true;
			await onchange(before);
			busy = false;
			return;
		}
		typed = '';
	}

	async function applyDraft() {
		open = false;
		error = '';
		if (draft.join() !== codes.join()) await change(draft);
	}
</script>

<section class="rounded-xl border bg-card p-4" aria-labelledby="sec-voucher">
	<h3 id="sec-voucher" class="flex items-center gap-2 font-semibold">
		<TicketPercentIcon class="size-5 text-primary" aria-hidden="true" />{m.checkoutTitle}
		{#if busy}
			<LoaderCircle class="size-4 animate-spin text-muted-foreground" aria-hidden="true" />
			<span class="sr-only" role="status">{m.applying}</span>
		{/if}
	</h3>

	{#if chosen.length}
		<ul class="mt-3 space-y-2">
			{#each chosen as c (c.code)}
				<li
					class={cn(
						'flex items-start gap-2 rounded-lg p-2.5 pl-3 text-sm',
						c.reason ? 'bg-muted' : 'bg-primary/10'
					)}
				>
					<div class="min-w-0 flex-1">
						<p class="font-medium wrap-break-word">
							{c.name}
							{#if c.name !== c.code}
								<span class="font-mono text-xs text-muted-foreground">{c.code}</span>
							{/if}
						</p>
						{#if c.reason}
							<p class="text-xs text-muted-foreground">{c.reason}</p>
						{:else if isPositiveMoney(c.saving)}
							<p class="text-xs font-medium text-primary">{m.saves(formatRupiah(c.saving))}</p>
						{/if}
					</div>
					<button
						type="button"
						class="relative grid size-7 shrink-0 cursor-pointer place-items-center rounded-md text-muted-foreground transition-colors after:absolute after:-inset-2 hover:bg-foreground/10 hover:text-foreground"
						aria-label={m.remove(c.name)}
						disabled={busy}
						onclick={() => {
							error = '';
							void change(codes.filter((x) => x !== c.code));
						}}
					>
						<XIcon class="size-4" aria-hidden="true" />
					</button>
				</li>
			{/each}
		</ul>
	{/if}

	<label for="co-voucher" class="sr-only">{m.codeLabel}</label>
	<div class="mt-3 flex gap-2">
		<!-- No name: only applied codes go with the order. Enter applies instead of ordering. -->
		<Input
			id="co-voucher"
			bind:value={typed}
			maxlength={30}
			placeholder={m.codePlaceholder}
			autocomplete="off"
			autocapitalize="characters"
			spellcheck="false"
			aria-invalid={error ? 'true' : undefined}
			aria-describedby={error ? 'co-voucher-error' : undefined}
			class="h-11 min-w-0 flex-1 uppercase placeholder:normal-case"
			oninput={() => (error = '')}
			onkeydown={(e) => {
				if (e.key !== 'Enter') return;
				e.preventDefault();
				void applyTyped();
			}}
		/>
		<Button
			type="button"
			variant="outline"
			class="h-11"
			disabled={busy || !typed.trim()}
			onclick={applyTyped}
		>
			{m.apply}
		</Button>
	</div>
	{#if error}
		<p id="co-voucher-error" role="alert" class="mt-2 text-sm text-destructive">{error}</p>
	{/if}

	{#if choices.length}
		<button
			type="button"
			class="mt-2 flex min-h-11 w-full cursor-pointer items-center justify-between gap-2 rounded-md text-left text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
			onclick={() => {
				draft = [...codes];
				open = true;
			}}
		>
			{usable ? m.chooseCount(usable) : m.choose}
			<ChevronRightIcon class="size-4 shrink-0" aria-hidden="true" />
		</button>
	{/if}
</section>

<Dialog.Root bind:open>
	<Dialog.Content
		class="max-h-[85dvh] grid-rows-[auto_minmax(0,1fr)_auto] gap-4"
		closeLabel={t().addresses.close}
	>
		<Dialog.Header>
			<Dialog.Title>{m.chooseTitle}</Dialog.Title>
			<Dialog.Description>{m.chooseHelp}</Dialog.Description>
		</Dialog.Header>
		<ul class="-mx-1 space-y-3 overflow-y-auto px-1 py-1">
			{#each choices as v (v.id + v.code)}
				<li>
					<label
						class={cn(
							'grid rounded-xl has-checked:ring-2 has-checked:ring-primary has-focus-visible:ring-2 has-focus-visible:ring-ring',
							canPick(v) ? 'cursor-pointer' : 'cursor-not-allowed opacity-70'
						)}
					>
						<PromoTicket promotion={v}>
							{#snippet action()}
								<span class="ml-auto flex items-center gap-2">
									{#if v.reason === '' && isPositiveMoney(v.saving)}
										<span class="text-sm font-semibold text-primary">
											{m.saves(formatRupiah(v.saving))}
										</span>
									{/if}
									<input
										type="checkbox"
										class="size-5 accent-primary"
										aria-label={v.name}
										checked={draft.includes(v.code ?? '')}
										disabled={!canPick(v) && !draft.includes(v.code ?? '')}
										onchange={() => (draft = togglePick(draft, v, choices))}
									/>
								</span>
							{/snippet}
						</PromoTicket>
					</label>
					{#if v.reason && !(delivering && v.reason === 'needs_delivery')}
						<p class="mt-1 px-1 text-xs text-muted-foreground">
							{voucherReason({ ...v, reason: v.reason }, currentLocale())}
						</p>
					{/if}
				</li>
			{/each}
		</ul>
		<Button type="button" size="lg" onclick={applyDraft}>{m.apply}</Button>
	</Dialog.Content>
</Dialog.Root>
