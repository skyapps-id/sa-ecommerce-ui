<script lang="ts">
	import { enhance } from '$app/forms';
	import { codeMessage, voucherReason } from '@sa-ecommerce/api';
	import TicketPercentIcon from '@lucide/svelte/icons/ticket-percent';
	import Seo from '#lib/components/Seo.svelte';
	import PromoTicket from '#lib/components/promo/PromoTicket.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { currentLocale, href, t } from '#lib/i18n/page.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const m = $derived(t().vouchers);
	const problem = $derived(
		form && 'code' in form && form.code
			? form.reason
				? voucherReason({ reason: form.reason }, currentLocale())
				: codeMessage(form.code, currentLocale())
			: ''
	);
	let busy = $state(false);
</script>

<Seo title={m.title} noindex />

<section class="rounded-2xl border bg-card p-5 shadow-xs sm:p-6" aria-labelledby="vouchers-title">
	<div class="grid gap-4 lg:grid-cols-2 lg:items-center lg:gap-8">
		<div>
			<h1 id="vouchers-title" class="text-xl font-semibold">{m.title}</h1>
			<p class="mt-0.5 text-sm text-muted-foreground">{m.help}</p>
		</div>
		<form
			method="post"
			{@attach enhance(() => {
				busy = true;
				return async ({ update }) => {
					await update();
					busy = false;
				};
			})}
		>
			<label for="voucher-code" class="text-sm font-medium">{m.codeLabel}</label>
			<div class="mt-1.5 flex gap-2">
				<Input
					id="voucher-code"
					name="code"
					value={form && 'typed' in form ? form.typed : ''}
					required
					maxlength={30}
					placeholder={m.codePlaceholder}
					autocomplete="off"
					autocapitalize="characters"
					spellcheck="false"
					aria-invalid={problem ? 'true' : undefined}
					aria-describedby="voucher-code-note"
					class="h-11 min-w-0 flex-1 uppercase placeholder:normal-case"
				/>
				<Button type="submit" class="h-11" disabled={busy}>{busy ? m.saving : m.save}</Button>
			</div>
			<p
				id="voucher-code-note"
				aria-live="polite"
				class="mt-1.5 text-sm empty:hidden {problem ? 'text-destructive' : 'text-primary'}"
			>
				{problem || (form && 'saved' in form ? m.saved : '')}
			</p>
		</form>
	</div>
</section>

{#if data.vouchers.length}
	<ul class={['mt-4 grid gap-4', data.vouchers.length > 1 && 'lg:grid-cols-2']}>
		{#each data.vouchers as v (v.id + v.code)}
			<li class="grid"><PromoTicket promotion={v} shop /></li>
		{/each}
	</ul>
{:else}
	<div
		class="mt-4 flex flex-col items-center gap-3 rounded-2xl border border-dashed bg-card px-6 py-12 text-center"
	>
		<span class="grid size-14 place-items-center rounded-full bg-secondary text-primary">
			<TicketPercentIcon class="size-7" aria-hidden="true" />
		</span>
		<p class="text-muted-foreground">{m.empty}</p>
		<Button href={href('/promo')} variant="outline">{t().home.seePromo}</Button>
	</div>
{/if}
