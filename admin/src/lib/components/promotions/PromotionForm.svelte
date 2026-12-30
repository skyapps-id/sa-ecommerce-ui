<script lang="ts">
	import { untrack } from 'svelte';
	import { createMutation, createQuery, useQueryClient } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import LoaderCircleIcon from '@lucide/svelte/icons/loader-circle';
	import LockIcon from '@lucide/svelte/icons/lock';
	import TicketPercentIcon from '@lucide/svelte/icons/ticket-percent';
	import {
		promotionReward,
		promotionTerms,
		type Promotion,
		type PromotionAudience,
		type PromotionKind,
		type PromotionReward,
		type PromotionScope
	} from '@sa-ecommerce/api';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import { Switch } from '#lib/components/ui/switch/index.js';
	import MultiSelect from '#lib/components/MultiSelect.svelte';
	import FormField from './FormField.svelte';
	import NumberInput from './NumberInput.svelte';
	import TargetPicker from './TargetPicker.svelte';
	import { api, ApiError, errorMessage, fieldErrors } from '#lib/api.js';
	import { fromLocalInput } from '#lib/banners.js';
	import { categoryOptions } from '#lib/categories.js';
	import { formatDateTime } from '#lib/format.js';
	import {
		AUDIENCES,
		checkPromotion,
		emptyPromotion,
		formTerms,
		KINDS,
		promotionForm,
		promotionInput,
		REWARDS,
		SCOPES,
		type PromotionForm,
		type PromotionProblem
	} from '#lib/promotions.js';
	import { formatQty, nativeSelect } from '#lib/stock.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import { cn } from '#lib/utils.js';

	interface Props {
		/** Absent on the create page. */
		promotion?: Promotion;
		onSaved?: (p: Promotion) => void;
	}

	let { promotion, onSaved }: Props = $props();

	const queryClient = useQueryClient();
	const m = $derived(t());
	const mp = $derived(m.promotions);

	let f = $state<PromotionForm>(emptyPromotion());
	let errors = $state<Record<string, string>>({});

	// Load the form again when the saved promotion changes, not on every refetch.
	let loaded = '';
	$effect(() => {
		// Once locked, the form shows what is saved, not what was still being typed.
		const version = promotion
			? `${locked}${JSON.stringify(promotionInput(promotionForm(promotion)))}`
			: 'new';
		if (version === loaded) return;
		loaded = version;
		f = promotion ? promotionForm(promotion) : emptyPromotion();
		errors = {};
	});

	// A marked field is cleared once it is right again.
	let activating = false;
	$effect(() => {
		const still = checkPromotion(f, activating) as string[];
		void JSON.stringify(f);
		untrack(() => {
			if (Object.keys(errors).length) {
				errors = Object.fromEntries(Object.entries(errors).filter(([k]) => still.includes(k)));
			}
		});
	});

	const ended = $derived(promotion?.status === 'ended');
	/** Shoppers are using it: pause it before changing its rules. */
	const locked = $derived(ended || promotion?.state === 'live');
	const paused = $derived(promotion?.status === 'paused');
	const past = $derived(!ended && promotion?.state === 'ended');

	const loyaltyQ = createQuery(() => ({
		queryKey: ['settings', 'loyalty'],
		queryFn: () => api.admin.settings.loyalty()
	}));
	const tiers = $derived(loyaltyQ.data?.enabled ? loyaltyQ.data.tiers : []);

	// All categories at once, so nested ones show their path.
	async function findCategories(q: string) {
		const { list } = await queryClient.fetchQuery({
			queryKey: ['categories', 'all'],
			queryFn: () => api.admin.categories.list({ limit: 100 }),
			staleTime: 60_000
		});
		const s = q.toLowerCase();
		return categoryOptions(list)
			.filter((c) => c.label.toLowerCase().includes(s))
			.map((c) => ({ id: c.id, name: c.label }));
	}
	async function findProducts(q: string) {
		const { list } = await api.admin.products.list({ search: q || undefined, limit: 20 });
		return list.map((p) => ({ id: p.id, name: p.name, note: p.category.name }));
	}
	async function findCustomers(q: string) {
		const { list } = await api.admin.customers.list({ q, limit: 20 });
		return list.map((c) => ({ id: c.id, name: c.name, note: c.email }));
	}

	const save = createMutation(() => ({
		mutationFn: async (activate: boolean) => {
			const input = promotionInput(f, promotion);
			if (!promotion) {
				return api.admin.promotions.create({
					...input,
					code: f.kind === 'voucher' ? f.code.trim() : '',
					activate
				});
			}
			const saved = await api.admin.promotions.update(promotion.id, input);
			return activate ? api.admin.promotions.setStatus(promotion.id, 'activate') : saved;
		},
		onSuccess: (saved) => {
			queryClient.setQueryData(['promotions', 'detail', saved.id], saved);
			void queryClient.invalidateQueries({ queryKey: ['promotions', 'list'] });
			toast.success(mp.saved);
			onSaved?.(saved);
		},
		onError: (e) => {
			// It may have gone live, or been saved without resuming.
			if (promotion) {
				void queryClient.invalidateQueries({ queryKey: ['promotions', 'detail', promotion.id] });
			}
			if (e instanceof ApiError && e.code === 'VOUCHER_CODE_TAKEN') {
				errors = { code: errorMessage(e) };
			} else {
				errors = Object.fromEntries(
					Object.entries(fieldErrors(e)).map(([k, reason]) => [
						k,
						mp.problems[k as PromotionProblem] ?? reason
					])
				);
			}
			toast.error(errorMessage(e));
			focusProblem();
		}
	}));

	const focusProblem = () =>
		setTimeout(() => document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());

	function submit(e: SubmitEvent) {
		e.preventDefault();
		const activate = (e.submitter as HTMLButtonElement | null)?.value === 'activate';
		// A saved voucher has its codes on their own tab.
		activating = activate && !promotion;
		const problems = checkPromotion(f, activating);
		errors = Object.fromEntries(problems.map((p) => [p, mp.problems[p]]));
		if (problems.length) {
			toast.error(mp.fixErrors);
			focusProblem();
			return;
		}
		save.mutate(activate);
	}

	const err = (k: PromotionProblem) => errors[k];
	const hasCap = $derived(f.reward === 'percentage' || f.reward === 'free_shipping');
	const fiveFields = $derived(f.reward === 'percentage' || f.reward === 'buy_x_get_y');
	const newVoucher = $derived(!promotion && f.kind === 'voucher');

	const count = (n: string) => formatQty(n, locale.current);
	const names = (list: { name: string }[]) => {
		const shown = list.slice(0, 3).map((x) => x.name);
		return shown.join(', ') + (list.length > 3 ? ` +${list.length - 3}` : '');
	};
	const reward = $derived(promotionReward(formTerms(f), locale.current));
	// The targets by name, in place of "Selected products".
	const facts = $derived.by(() => {
		const terms = promotionTerms(
			{ ...formTerms(f), scope: 'all', audience: 'everyone' },
			locale.current
		);
		if (f.scope !== 'all') {
			const list = f.scope === 'categories' ? f.categories : f.products;
			terms.push(names(list) || mp.scopes[f.scope]);
		}
		if (f.scope !== 'products' && f.excluded.length) {
			terms.push(`${mp.excludedLabel}: ${names(f.excluded)}`);
		}
		if (f.audience === 'tiers') {
			terms.push(names(tiers.filter((x) => f.tierIds.includes(x.id))) || mp.audiences.tiers);
		} else if (f.audience === 'customers') {
			terms.push(names(f.customers) || mp.audiences.customers);
		} else if (f.audience !== 'everyone') {
			terms.push(mp.audiences[f.audience]);
		}
		if (f.usageLimit) terms.push(mp.quota(count(f.usageLimit)));
		if (!f.combinable) terms.push(mp.alone);
		return terms.length ? terms : [mp.summaryNoTerms];
	});
	const how = $derived(
		f.kind === 'auto'
			? mp.summaryAuto
			: newVoucher && f.code.trim()
				? mp.summaryCode(f.code.trim().toUpperCase())
				: mp.summaryAnyCode
	);
	const when = $derived.by(() => {
		const starts = fromLocalInput(f.starts);
		const ends = fromLocalInput(f.ends);
		const from = starts ? mp.from(formatDateTime(starts, locale.current)) : '';
		return `${from} ${ends ? mp.until(formatDateTime(ends, locale.current)) : `(${mp.untilStopped})`}`;
	});
	const select = cn(nativeSelect, 'w-full');
	const card = 'space-y-3 rounded-xl border bg-card p-4 shadow-xs';
</script>

{#snippet toggle(
	id: string,
	label: string,
	help: string,
	checked: boolean,
	set: (on: boolean) => void
)}
	<div class="space-y-1.5">
		<Label for={id}>{label}</Label>
		<div class="flex h-9 items-center">
			<Switch {id} bind:checked={() => checked, set} aria-describedby="{id}-note" />
		</div>
		<p id="{id}-note" class="text-xs text-muted-foreground">{help}</p>
	</div>
{/snippet}

<form onsubmit={submit} novalidate>
	<fieldset disabled={locked} class="min-w-0 space-y-4">
		{#if promotion && (ended || past || promotion.state === 'live')}
			<p
				role="status"
				class={cn(
					'flex items-center gap-2 rounded-lg border px-4 py-3 text-sm',
					past ? 'border-warning/30 bg-warning/10 text-warning-text' : 'bg-muted'
				)}
			>
				{#if locked}<LockIcon class="size-4 shrink-0" aria-hidden="true" />{/if}
				{ended ? mp.endedNote : past ? mp.pastNote : mp.liveNote}
			</p>
		{/if}

		<section class={card} aria-labelledby="promo-basics">
			<h2 id="promo-basics" class="font-semibold">{mp.basics}</h2>
			<div class="grid gap-x-4 gap-y-3 sm:grid-cols-2 lg:grid-cols-4">
				<FormField
					id="promo-name"
					label={mp.name}
					help={mp.nameHelp}
					error={err('name')}
					class="sm:col-span-2"
				>
					{#snippet children(a)}<Input {...a} bind:value={f.name} maxlength={100} />{/snippet}
				</FormField>
				<FormField
					id="promo-kind"
					label={mp.kind}
					help={promotion ? mp.kindLocked : mp.kindHelp[f.kind]}
					error={err('kind')}
					class={newVoucher ? '' : 'sm:col-span-2'}
				>
					{#snippet children(a)}
						<select
							{...a}
							class={select}
							disabled={!!promotion}
							bind:value={() => f.kind, (v: PromotionKind) => (f.kind = v)}
						>
							{#each KINDS as k (k)}<option value={k}>{mp.kinds[k]}</option>{/each}
						</select>
					{/snippet}
				</FormField>
				{#if newVoucher}
					<FormField id="promo-code" label={mp.code} help={mp.codeHelp} error={err('code')}>
						{#snippet children(a)}
							<Input
								{...a}
								bind:value={f.code}
								maxlength={30}
								autocomplete="off"
								autocapitalize="characters"
								spellcheck="false"
								class="font-mono uppercase"
							/>
						{/snippet}
					</FormField>
				{/if}
				<FormField id="promo-starts" label={mp.starts} error={err('starts_at')}>
					{#snippet children(a)}
						<Input {...a} type="datetime-local" bind:value={f.starts} />
					{/snippet}
				</FormField>
				<FormField id="promo-ends" label={mp.ends} help={mp.endsHelp} error={err('ends_at')}>
					{#snippet children(a)}
						<Input {...a} type="datetime-local" bind:value={f.ends} />
					{/snippet}
				</FormField>
				<FormField id="promo-about" label={mp.about} help={mp.aboutHelp} class="sm:col-span-2">
					{#snippet children(a)}<Input
							{...a}
							bind:value={f.description}
							maxlength={500}
						/>{/snippet}
				</FormField>
				<FormField
					id="promo-name-en"
					label={mp.nameEn}
					help={m.common.englishHelp}
					class="sm:col-span-2"
				>
					{#snippet children(a)}
						<Input {...a} bind:value={f.nameEn} maxlength={100} lang="en" />
					{/snippet}
				</FormField>
				<FormField id="promo-about-en" label={mp.aboutEn} class="sm:col-span-2">
					{#snippet children(a)}
						<Input {...a} bind:value={f.descriptionEn} maxlength={500} lang="en" />
					{/snippet}
				</FormField>
			</div>
		</section>

		<section class={card} aria-labelledby="promo-reward-title">
			<h2 id="promo-reward-title" class="font-semibold">{mp.rewardTitle}</h2>
			<div
				class={cn(
					'grid gap-x-4 gap-y-3 sm:grid-cols-2',
					fiveFields ? 'lg:grid-cols-5' : 'lg:grid-cols-4'
				)}
			>
				<FormField
					id="promo-reward"
					label={mp.reward}
					help={f.reward === 'buy_x_get_y' ? mp.buyGetHelp : undefined}
					class={fiveFields ? 'sm:max-lg:col-span-2' : ''}
				>
					{#snippet children(a)}
						<select
							{...a}
							class={select}
							bind:value={() => f.reward, (v: PromotionReward) => (f.reward = v)}
						>
							{#each REWARDS as r (r)}<option value={r}>{mp.rewards[r]}</option>{/each}
						</select>
					{/snippet}
				</FormField>
				{#if f.reward === 'percentage'}
					<FormField id="promo-percent" label={mp.percent} error={err('percent')}>
						{#snippet children(a)}
							<Input {...a} bind:value={f.percent} inputmode="decimal" placeholder="10" />
						{/snippet}
					</FormField>
				{:else if f.reward === 'fixed_amount'}
					<FormField id="promo-amount" label={mp.amount} error={err('amount')}>
						{#snippet children(a)}
							<NumberInput {...a} bind:value={f.amount} placeholder="25.000" />
						{/snippet}
					</FormField>
				{:else if f.reward === 'buy_x_get_y'}
					<FormField id="promo-buy" label={mp.buy} error={err('buy_quantity')}>
						{#snippet children(a)}<NumberInput {...a} bind:value={f.buy} />{/snippet}
					</FormField>
					<FormField id="promo-get" label={mp.get} error={err('get_quantity')}>
						{#snippet children(a)}<NumberInput {...a} bind:value={f.get} />{/snippet}
					</FormField>
				{/if}
				{#if hasCap}
					<FormField
						id="promo-max"
						label={f.reward === 'percentage' ? mp.maxDiscount : mp.maxShipping}
						error={err('max_discount')}
					>
						{#snippet children(a)}
							<NumberInput {...a} bind:value={f.maxDiscount} placeholder={mp.optional} />
						{/snippet}
					</FormField>
				{/if}
				<FormField id="promo-min-spend" label={mp.minSpend} error={err('min_spend')}>
					{#snippet children(a)}
						<NumberInput {...a} bind:value={f.minSpend} placeholder={mp.noMin} />
					{/snippet}
				</FormField>
				<FormField id="promo-min-qty" label={mp.minQuantity} error={err('min_quantity')}>
					{#snippet children(a)}
						<NumberInput {...a} bind:value={f.minQuantity} placeholder={mp.noMin} />
					{/snippet}
				</FormField>
			</div>
		</section>

		<section class={card} aria-labelledby="promo-target">
			<h2 id="promo-target" class="font-semibold">{mp.targetTitle}</h2>
			<div class="grid gap-x-4 gap-y-3 lg:grid-cols-2 lg:[&>:last-child:nth-child(odd)]:col-span-2">
				<FormField id="promo-scope" label={mp.scope} help={mp.scopeHelp}>
					{#snippet children(a)}
						<select
							{...a}
							class={select}
							bind:value={() => f.scope, (v: PromotionScope) => (f.scope = v)}
						>
							{#each SCOPES as s (s)}<option value={s}>{mp.scopes[s]}</option>{/each}
						</select>
					{/snippet}
				</FormField>
				<FormField
					id="promo-audience"
					label={mp.audience}
					help={f.audience === 'tiers' && loyaltyQ.data && !tiers.length ? mp.noTiers : undefined}
				>
					{#snippet children(a)}
						<select
							{...a}
							class={select}
							bind:value={() => f.audience, (v: PromotionAudience) => (f.audience = v)}
						>
							{#each AUDIENCES as x (x)}<option value={x}>{mp.audiences[x]}</option>{/each}
						</select>
					{/snippet}
				</FormField>
				{#if f.scope === 'categories'}
					<TargetPicker
						id="promo-categories"
						kind="category"
						label={mp.categoriesLabel}
						placeholder={mp.searchCategory}
						bind:value={f.categories}
						find={findCategories}
						error={err('category_ids')}
						disabled={locked}
					/>
				{:else if f.scope === 'products'}
					<TargetPicker
						id="promo-products"
						kind="product"
						label={mp.productsLabel}
						placeholder={mp.searchProduct}
						bind:value={f.products}
						find={findProducts}
						error={err('product_ids')}
						disabled={locked}
					/>
				{/if}
				{#if f.scope !== 'products'}
					<TargetPicker
						id="promo-excluded"
						kind="product"
						label={mp.excludedLabel}
						placeholder={mp.searchProduct}
						bind:value={f.excluded}
						find={findProducts}
						error={err('excluded_ids')}
						disabled={locked}
					/>
				{/if}
				{#if f.audience === 'tiers' && tiers.length}
					<div class="space-y-1.5">
						<p class="text-sm leading-none font-medium">{mp.tiersLabel}</p>
						<MultiSelect
							bind:value={f.tierIds}
							options={tiers.map((x) => ({ value: x.id, label: x.name }))}
							label={mp.tiersLabel}
							allLabel="-"
							class="w-full"
						/>
						{#if err('tier_ids')}
							<p class="text-xs text-destructive">{err('tier_ids')}</p>
						{/if}
					</div>
				{:else if f.audience === 'customers'}
					<TargetPicker
						id="promo-customers"
						kind="customer"
						label={mp.customersLabel}
						placeholder={mp.searchCustomer}
						bind:value={f.customers}
						find={findCustomers}
						error={err('customer_ids')}
						disabled={locked}
					/>
				{/if}
			</div>
		</section>

		<section class={card} aria-labelledby="promo-limits">
			<h2 id="promo-limits" class="font-semibold">{mp.limitTitle}</h2>
			<div
				class={cn(
					'grid gap-x-4 gap-y-3 sm:grid-cols-2',
					f.kind === 'voucher' ? 'lg:grid-cols-5' : 'lg:grid-cols-4'
				)}
			>
				<FormField
					id="promo-usage"
					label={mp.usageLimit}
					help={mp.usageHelp}
					error={err('usage_limit')}
				>
					{#snippet children(a)}
						<NumberInput {...a} bind:value={f.usageLimit} placeholder={mp.optional} />
					{/snippet}
				</FormField>
				<FormField
					id="promo-per-customer"
					label={mp.perCustomer}
					help={mp.perCustomerHelp}
					error={err('per_customer_limit')}
				>
					{#snippet children(a)}
						<NumberInput {...a} bind:value={f.perCustomer} placeholder={mp.optional} />
					{/snippet}
				</FormField>
				<FormField
					id="promo-priority"
					label={mp.priority}
					help={mp.priorityHelp}
					error={err('priority')}
				>
					{#snippet children(a)}<NumberInput {...a} bind:value={f.priority} />{/snippet}
				</FormField>
				{@render toggle(
					'promo-combinable',
					mp.combinable,
					mp.combinableHelp,
					f.combinable,
					(on) => (f.combinable = on)
				)}
				{#if f.kind === 'voucher'}
					{@render toggle(
						'promo-listed',
						mp.listed,
						mp.listedHelp,
						f.listed,
						(on) => (f.listed = on)
					)}
				{/if}
			</div>
		</section>

		<section
			class="overflow-hidden rounded-xl border bg-card shadow-xs"
			aria-labelledby="promo-summary"
		>
			<div class="flex gap-4 p-4 sm:p-5">
				<span
					class="grid size-12 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary max-sm:hidden"
				>
					<TicketPercentIcon class="size-6" aria-hidden="true" />
				</span>
				<div class="min-w-0 flex-1">
					<h2 id="promo-summary" class="text-xs font-medium text-muted-foreground">{mp.summary}</h2>
					<p class="mt-0.5 text-lg font-semibold wrap-break-word">
						{reward}{f.name.trim() ? ` · ${f.name.trim()}` : ''}
					</p>
					<p class="mt-0.5 text-sm text-muted-foreground">{how} · {when}</p>
					<ul class="mt-3 flex flex-wrap gap-1.5">
						{#each facts as fact, i (i)}
							<li class="max-w-full truncate rounded-md bg-secondary px-2 py-1 text-xs">{fact}</li>
						{/each}
					</ul>
				</div>
			</div>
			{#if !locked}
				<div class="flex flex-wrap justify-end gap-2 border-t p-4">
					{#if promotion}
						<Button
							type="submit"
							variant={paused ? 'outline' : 'default'}
							disabled={save.isPending}
							class="max-sm:w-full"
						>
							{#if save.isPending && !paused}
								<LoaderCircleIcon class="animate-spin" aria-hidden="true" />
							{/if}
							{save.isPending && !paused ? m.common.saving : mp.save}
						</Button>
						{#if paused}
							<Button
								type="submit"
								value="activate"
								disabled={save.isPending}
								class="max-sm:w-full"
							>
								{#if save.isPending}
									<LoaderCircleIcon class="animate-spin" aria-hidden="true" />
								{/if}
								{save.isPending ? m.common.saving : mp.saveResume}
							</Button>
						{/if}
					{:else}
						<Button
							type="submit"
							variant="outline"
							value="draft"
							disabled={save.isPending}
							class="max-sm:w-full"
						>
							{mp.saveDraft}
						</Button>
						<Button type="submit" value="activate" disabled={save.isPending} class="max-sm:w-full">
							{#if save.isPending}
								<LoaderCircleIcon class="animate-spin" aria-hidden="true" />
							{/if}
							{save.isPending ? m.common.saving : mp.saveActivate}
						</Button>
					{/if}
				</div>
			{/if}
		</section>
	</fieldset>
</form>
