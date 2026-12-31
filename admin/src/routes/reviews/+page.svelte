<script lang="ts">
	import {
		createMutation,
		createQuery,
		keepPreviousData,
		useQueryClient
	} from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import ChevronLeftIcon from '@lucide/svelte/icons/chevron-left';
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import EyeIcon from '@lucide/svelte/icons/eye';
	import EyeOffIcon from '@lucide/svelte/icons/eye-off';
	import ImageIcon from '@lucide/svelte/icons/image';
	import MessageSquareTextIcon from '@lucide/svelte/icons/message-square-text';
	import ReplyIcon from '@lucide/svelte/icons/reply';
	import SearchIcon from '@lucide/svelte/icons/search';
	import StarIcon from '@lucide/svelte/icons/star';
	import type { AdminReview, ReviewStatus } from '@sa-ecommerce/api';
	import { replaceState } from '$app/navigation';
	import { page as appPage } from '$app/state';
	import MultiSelect from '#lib/components/MultiSelect.svelte';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import ReplyDialog from '#lib/components/reviews/ReplyDialog.svelte';
	import { Badge } from '@sa-ecommerce/ui/components/ui/badge/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { Skeleton } from '@sa-ecommerce/ui/components/ui/skeleton/index.js';
	import { api, errorMessage } from '@sa-ecommerce/ui/api.js';
	import { formatDateTime } from '@sa-ecommerce/ui/format.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';

	const queryClient = useQueryClient();
	const m = $derived(t());
	const mr = $derived(m.reviews);
	const LIMIT = 20;
	const RATINGS = ['5', '4', '3', '2', '1'];
	const STATUSES: ReviewStatus[] = ['visible', 'hidden'];
	const url = appPage.url.searchParams;

	// The filter lives in the URL so a reload or the back button keeps it.
	const picked = <T extends string>(key: string, known: T[]) =>
		known.filter((v) => (url.get(key) ?? '').split(',').includes(v));
	let searchInput = $state(url.get('q') ?? '');
	let search = $state(url.get('q') ?? '');
	let rating = $state(picked('rating', RATINGS));
	let status = $state(picked('status', STATUSES));
	let page = $state(1);

	$effect(() => {
		const v = searchInput.trim();
		const timer = setTimeout(() => {
			if (v !== search) {
				search = v;
				page = 1;
			}
		}, 300);
		return () => clearTimeout(timer);
	});

	$effect(() => {
		const q = new URLSearchParams();
		if (search) q.set('q', search);
		if (rating.length) q.set('rating', rating.join(','));
		if (status.length) q.set('status', status.join(','));
		try {
			replaceState(q.size ? `?${q}` : appPage.url.pathname, {});
		} catch {
			// The router is not ready on the first run; the URL already matches.
		}
	});

	const settingsQ = createQuery(() => ({
		queryKey: ['settings', 'reviews'],
		queryFn: () => api.admin.settings.reviews()
	}));
	const listQ = createQuery(() => ({
		queryKey: ['reviews', { search, rating, status, page }],
		queryFn: () => api.admin.reviews.list({ q: search, rating, status, page, limit: LIMIT }),
		placeholderData: keepPreviousData
	}));
	const rows = $derived(listQ.data?.list ?? []);
	const hasMore = $derived(listQ.data?.pagination.has_more ?? false);
	const refresh = () => queryClient.invalidateQueries({ queryKey: ['reviews'] });

	let replying = $state<AdminReview | null>(null);
	const visibility = createMutation(() => ({
		mutationFn: (r: AdminReview) => api.admin.reviews.setHidden(r.id, !r.is_hidden),
		onSuccess: (r) => {
			toast.success(r.is_hidden ? mr.hidden : mr.shown);
			return refresh();
		},
		onError: (e) => toast.error(errorMessage(e))
	}));
</script>

<PageHeader title={mr.title} description={mr.description} />

{#if settingsQ.data && !settingsQ.data.enabled}
	<div
		class="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm"
	>
		<EyeOffIcon class="size-4 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
		<p class="font-medium">{mr.offTitle}</p>
		<a href="/settings/general#sec-reviews" class="font-medium text-primary hover:underline">
			{mr.offLink}
		</a>
	</div>
{/if}

<div class="flex flex-wrap items-center gap-3">
	<div class="relative w-full sm:max-w-sm">
		<label for="review-search" class="sr-only">{mr.searchPlaceholder}</label>
		<SearchIcon
			class="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
			aria-hidden="true"
		/>
		<Input
			id="review-search"
			type="search"
			bind:value={searchInput}
			placeholder={mr.searchPlaceholder}
			class="pl-8"
		/>
	</div>
	<MultiSelect
		bind:value={rating}
		options={RATINGS.map((value) => ({ value, label: mr.star(Number(value)) }))}
		label={mr.rating}
		allLabel={mr.allRatings}
		onchange={() => (page = 1)}
		class="w-full sm:w-44"
	/>
	<MultiSelect
		bind:value={status}
		options={STATUSES.map((value) => ({ value, label: mr.status[value] }))}
		label={m.common.status}
		allLabel={m.stockDocs.allStatuses}
		onchange={() => (page = 1)}
		class="w-full sm:w-44"
	/>
</div>

<div class="overflow-hidden rounded-xl border bg-card shadow-xs">
	{#if listQ.isPending}
		<div class="space-y-3 p-5">
			{#each { length: 4 }, i (i)}<Skeleton class="h-20 w-full" />{/each}
		</div>
	{:else if rows.length === 0}
		<div class="flex flex-col items-center gap-3 px-6 py-14 text-center text-sm">
			<span class="grid size-12 place-items-center rounded-full bg-primary/10 text-primary">
				<MessageSquareTextIcon class="size-6" aria-hidden="true" />
			</span>
			<p class={listQ.error ? 'text-destructive' : 'text-muted-foreground'}>
				{listQ.error
					? errorMessage(listQ.error)
					: search || rating.length || status.length
						? mr.noMatch
						: mr.none}
			</p>
		</div>
	{:else}
		<ul class="divide-y">
			{#each rows as r (r.id)}
				<li class="flex flex-col gap-4 p-4 text-sm sm:p-5 lg:flex-row lg:items-start">
					<a
						href="/products/{r.product_id}"
						class="group flex items-center gap-3 lg:w-64 lg:shrink-0"
					>
						<span class="size-12 shrink-0 overflow-hidden rounded-lg bg-muted">
							{#if r.image_url}
								<img src={r.image_url} alt="" loading="lazy" class="size-full object-cover" />
							{:else}
								<span class="grid size-full place-items-center">
									<ImageIcon class="size-5 text-muted-foreground/50" aria-hidden="true" />
								</span>
							{/if}
						</span>
						<span class="min-w-0">
							<span class="line-clamp-2 font-medium group-hover:underline">{r.product_name}</span>
							{#if r.variant_label}
								<span class="block truncate text-xs text-muted-foreground">{r.variant_label}</span>
							{/if}
						</span>
					</a>

					<div class="min-w-0 flex-1">
						<div class="flex flex-wrap items-center gap-x-3 gap-y-1">
							<span class="flex" role="img" aria-label={mr.star(r.rating)}>
								{#each { length: 5 }, i (i)}
									<StarIcon
										class={cn(
											'size-4 fill-current',
											i < r.rating ? 'text-amber-500' : 'text-muted-foreground/25'
										)}
									/>
								{/each}
							</span>
							<Badge variant={r.is_hidden ? 'muted' : 'success'}>
								{mr.status[r.is_hidden ? 'hidden' : 'visible']}
							</Badge>
						</div>
						<p
							class={cn(
								'mt-2 wrap-anywhere whitespace-pre-line',
								!r.comment && 'text-muted-foreground italic'
							)}
						>
							{r.comment || mr.noComment}
						</p>
						<p class="mt-2 flex flex-wrap gap-x-2 text-xs text-muted-foreground">
							<span>{r.author}</span><span aria-hidden="true">·</span>
							<a href="/orders/{r.order_no}" class="text-primary hover:underline">
								{mr.order(r.order_no)}
							</a>
							<span aria-hidden="true">·</span>
							<time datetime={r.created_at}>{formatDateTime(r.created_at, locale.current)}</time>
						</p>
						{#if r.reply}
							<div class="mt-3 rounded-lg bg-muted p-3">
								<p class="text-xs font-medium text-muted-foreground">{mr.yourReply}</p>
								<p class="mt-0.5 wrap-anywhere whitespace-pre-line">{r.reply}</p>
							</div>
						{/if}
					</div>

					<div class="flex shrink-0 gap-2 max-sm:*:flex-1">
						<Button variant="outline" size="sm" onclick={() => (replying = r)}>
							<ReplyIcon aria-hidden="true" />{r.reply ? mr.editReply : mr.reply}
						</Button>
						<Button
							variant="outline"
							size="sm"
							disabled={visibility.isPending}
							onclick={() => visibility.mutate(r)}
						>
							{#if r.is_hidden}<EyeIcon aria-hidden="true" />{mr.show}
							{:else}<EyeOffIcon aria-hidden="true" />{mr.hide}{/if}
						</Button>
					</div>
				</li>
			{/each}
		</ul>
	{/if}
</div>

<nav aria-label={m.common.pagination} class="flex items-center justify-end gap-2">
	<span class="text-muted-foreground">{m.common.page(page)}</span>
	<Button
		variant="outline"
		size="icon-sm"
		disabled={page === 1}
		onclick={() => (page -= 1)}
		aria-label={m.common.previousPage}
	>
		<ChevronLeftIcon aria-hidden="true" />
	</Button>
	<Button
		variant="outline"
		size="icon-sm"
		disabled={!hasMore}
		onclick={() => (page += 1)}
		aria-label={m.common.nextPage}
	>
		<ChevronRightIcon aria-hidden="true" />
	</Button>
</nav>

<ReplyDialog bind:review={replying} onsaved={refresh} />
