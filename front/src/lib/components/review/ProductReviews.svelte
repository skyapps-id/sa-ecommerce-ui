<script lang="ts">
	import type { ListResult, ProductRating, PublicReview, ReviewSort } from '@sa-ecommerce/api';
	import LoaderCircle from '@lucide/svelte/icons/loader-circle';
	import MessageSquareText from '@lucide/svelte/icons/message-square-text';
	import StarIcon from '@lucide/svelte/icons/star';
	import StoreIcon from '@lucide/svelte/icons/store';
	import { Button } from '#lib/components/ui/button/index.js';
	import { formatDate } from '#lib/format.js';
	import { currentLocale, store, t } from '#lib/i18n/page.js';
	import { ratingText } from '#lib/review.js';
	import { cn } from '#lib/utils.js';
	import Stars from './Stars.svelte';

	interface Props {
		productId: string;
		rating: ProductRating;
		/** The first page, rendered on the server. */
		first: ListResult<PublicReview>;
	}
	let { productId, rating, first }: Props = $props();

	const m = $derived(t().reviews);
	const locale = $derived(currentLocale());
	const SORTS: ReviewSort[] = ['newest', 'highest', 'lowest'];

	let star = $state(0);
	let sort = $state<ReviewSort>('newest');
	/** What replaced the first page: after a filter, a sort or "more". */
	let loaded = $state<{ list: PublicReview[]; page: number; more: boolean } | null>(null);
	let busy = $state(false);
	let failed = $state(false);

	const list = $derived(loaded?.list ?? first.list);
	const more = $derived(loaded?.more ?? first.pagination.has_more);
	const bars = $derived(
		rating.stars
			.map((count, i) => ({ n: i + 1, count, share: (count / rating.count) * 100 }))
			.reverse()
	);

	let asked = 0;
	async function load(page: number) {
		const ask = ++asked;
		busy = true;
		failed = false;
		const q = new URLSearchParams({ sort, page: String(page) });
		if (star) q.set('rating', String(star));
		try {
			const res = await fetch(`/api/products/${productId}/reviews?${q}`);
			if (!res.ok) throw new Error(String(res.status));
			const next: ListResult<PublicReview> = await res.json();
			// A later choice has been made meanwhile.
			if (ask !== asked) return;
			const had = page > 1 ? list : [];
			// A review written meanwhile pushes one onto the next page: skip what is there.
			const fresh = next.list.filter((r) => !had.some((h) => h.id === r.id));
			loaded = { list: [...had, ...fresh], page, more: next.pagination.has_more };
		} catch {
			if (ask === asked) failed = true;
		} finally {
			if (ask === asked) busy = false;
		}
	}

	function pick(n: number) {
		star = star === n ? 0 : n;
		void load(1);
	}
</script>

<section
	id="reviews"
	class="mt-6 grid scroll-mt-24 gap-x-10 gap-y-6 rounded-3xl border bg-card p-5 shadow-xs sm:p-8 {rating.count
		? 'lg:grid-cols-[17rem_minmax(0,1fr)]'
		: ''}"
	aria-labelledby="reviews-title"
>
	<div class="min-w-0">
		<div class="flex items-center gap-3">
			<span
				class="grid size-10 shrink-0 place-items-center rounded-xl bg-secondary text-primary"
				aria-hidden="true"
			>
				<MessageSquareText class="size-5" />
			</span>
			<div class="min-w-0">
				<h2 id="reviews-title" class="text-lg font-semibold">{m.title}</h2>
				{#if !rating.count}<p class="text-sm text-muted-foreground">{m.empty}</p>{/if}
			</div>
		</div>
		{#if rating.count}
			<div
				class="mt-5 max-lg:grid max-lg:items-center max-lg:gap-x-10 max-lg:gap-y-4 sm:max-lg:grid-cols-[auto_1fr]"
			>
				<div class="flex items-center gap-4">
					<p class="font-heading text-5xl font-bold tabular-nums">
						{ratingText(rating.average, locale)}
					</p>
					<div>
						<Stars value={rating.average} />
						<p class="mt-0.5 text-sm text-muted-foreground">{m.count(rating.count)}</p>
					</div>
				</div>
				<ul class="lg:mt-4" aria-label={m.filterLabel}>
					{#each bars as b (b.n)}
						<li>
							<button
								type="button"
								aria-pressed={star === b.n}
								aria-label={m.filterStar(b.n, b.count)}
								disabled={!b.count}
								onclick={() => pick(b.n)}
								class={cn(
									'flex h-11 w-full items-center gap-2.5 rounded-lg px-2 text-sm tabular-nums transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none md:h-8',
									b.count ? 'cursor-pointer hover:bg-muted' : 'text-muted-foreground',
									star === b.n && 'bg-secondary font-semibold text-primary hover:bg-secondary'
								)}
							>
								<span class="flex w-7 shrink-0 items-center justify-between">
									{b.n}<StarIcon class="size-3.5 fill-current text-amber-500" aria-hidden="true" />
								</span>
								<span class="h-2 flex-1 overflow-hidden rounded-full bg-muted" aria-hidden="true">
									<span class="block h-full rounded-full bg-amber-500" style:width="{b.share}%"
									></span>
								</span>
								<span class="w-8 shrink-0 text-right">{b.count}</span>
							</button>
						</li>
					{/each}
				</ul>
			</div>
		{/if}
	</div>

	{#if rating.count}
		<div class="min-w-0" aria-busy={busy}>
			<div class="flex min-h-10 flex-wrap items-center justify-between gap-3 border-b pb-4">
				<p class="text-sm font-semibold" aria-live="polite">
					{star ? m.onlyStar(star) : m.all}
					{#if star}
						<button
							type="button"
							class="ml-2 cursor-pointer font-medium text-primary hover:underline"
							onclick={() => pick(star)}
						>
							{m.showAll}
						</button>
					{/if}
				</p>
				{#if rating.count > 1}
					<label class="flex items-center gap-2 text-sm">
						<span class="text-muted-foreground">{m.sortLabel}</span>
						<select
							bind:value={sort}
							onchange={() => load(1)}
							class="h-11 rounded-md border border-input bg-background px-3 text-sm md:h-10"
						>
							{#each SORTS as s (s)}<option value={s}>{m.sorts[s]}</option>{/each}
						</select>
					</label>
				{/if}
			</div>
			<ul class={cn('divide-y transition-opacity', busy && 'opacity-60')}>
				{#each list as r (r.id)}
					<li class="py-5 text-sm">
						<div class="flex items-start gap-3">
							<span
								class="grid size-10 shrink-0 place-items-center rounded-full bg-secondary font-semibold text-primary uppercase"
								aria-hidden="true"
							>
								{[...r.author][0] ?? '?'}
							</span>
							<div class="min-w-0 flex-1">
								<div class="flex flex-wrap items-baseline justify-between gap-x-4">
									<p class="font-semibold wrap-anywhere">{r.author}</p>
									<time datetime={r.created_at} class="text-xs text-muted-foreground">
										{formatDate(r.created_at, locale)}
									</time>
								</div>
								<div class="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
									<Stars value={r.rating} />
									{#if r.variant_label}
										<span class="text-xs text-muted-foreground">{r.variant_label}</span>
									{/if}
								</div>
								{#if r.comment}
									<p class="mt-2 max-w-prose leading-relaxed wrap-anywhere whitespace-pre-line">
										{r.comment}
									</p>
								{/if}
								{#if r.reply}
									<div class="mt-3 max-w-prose rounded-xl bg-muted/60 p-4">
										<p class="flex items-center gap-1.5 font-semibold">
											<StoreIcon class="size-4 text-primary" aria-hidden="true" />{m.replyFrom(
												store().name
											)}
										</p>
										<p class="mt-1 leading-relaxed wrap-anywhere whitespace-pre-line">{r.reply}</p>
									</div>
								{/if}
							</div>
						</div>
					</li>
				{/each}
			</ul>
			{#if failed}<p role="alert" class="pb-3 text-sm text-destructive">{m.failed}</p>{/if}
			{#if more}
				<Button
					variant="outline"
					class="w-full sm:w-auto"
					disabled={busy}
					onclick={() => load((loaded?.page ?? 1) + 1)}
				>
					{#if busy}<LoaderCircle class="animate-spin" aria-hidden="true" />{/if}{m.more}
				</Button>
			{/if}
		</div>
	{/if}
</section>
