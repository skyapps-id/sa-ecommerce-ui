<script lang="ts">
	import { enhance } from '$app/forms';
	import type { OrderItem } from '@sa-ecommerce/api';
	import LoaderCircle from '@lucide/svelte/icons/loader-circle';
	import StarIcon from '@lucide/svelte/icons/star';
	import FormAlert from '#lib/components/form/FormAlert.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import { t } from '#lib/i18n/page.js';
	import { cn } from '#lib/utils.js';

	/** The item being reviewed; null keeps the dialog closed. */
	let { item = $bindable() }: { item: OrderItem | null } = $props();

	const m = $derived(t().reviews);
	const STARS = [1, 2, 3, 4, 5] as const;

	let rating = $state(0);
	let hovered = $state(0);
	let comment = $state('');
	let code = $state<string>();
	let busy = $state(false);

	$effect(() => {
		if (!item) return;
		rating = item.review?.rating ?? 0;
		comment = item.review?.comment ?? '';
		hovered = 0;
		code = undefined;
	});

	const shown = $derived(hovered || rating);
</script>

<Dialog.Root
	bind:open={
		() => !!item,
		(open) => {
			if (!open && !busy) item = null;
		}
	}
>
	<Dialog.Content closeLabel={t().addresses.close}>
		<Dialog.Header>
			<Dialog.Title class="text-lg font-semibold">
				{item?.review ? m.editTitle : m.writeTitle}
			</Dialog.Title>
			<Dialog.Description class="wrap-break-word">
				{[item?.product_name, item?.variant_label].filter(Boolean).join(' · ')}
			</Dialog.Description>
		</Dialog.Header>
		<form
			method="post"
			action="?/review"
			class="space-y-4"
			{@attach enhance(() => {
				busy = true;
				return async ({ result, update }) => {
					// What the page shows comes from the order, read again by update().
					await update({ reset: false });
					busy = false;
					if (result.type === 'failure') code = String(result.data?.code ?? '');
					if (result.type === 'success') item = null;
				};
			})}
		>
			<FormAlert {code} />
			<input type="hidden" name="variant_id" value={item?.variant_id} />
			<fieldset class="rounded-2xl bg-muted/60 p-4 text-center">
				<legend class="sr-only">{m.ratingLabel}</legend>
				<div class="flex justify-center" onpointerleave={() => (hovered = 0)} role="presentation">
					{#each STARS as n (n)}
						<label
							class="grid size-12 cursor-pointer place-items-center rounded-lg has-focus-visible:ring-2 has-focus-visible:ring-ring"
							onpointerenter={(e) => {
								if (e.pointerType === 'mouse') hovered = n;
							}}
						>
							<input
								type="radio"
								name="rating"
								value={n}
								bind:group={rating}
								required
								class="sr-only"
								aria-label={`${m.stars(n)}: ${m.words[n]}`}
							/>
							<StarIcon
								class={cn(
									'size-9 fill-current transition-colors',
									n <= shown ? 'text-amber-500' : 'text-border'
								)}
								aria-hidden="true"
							/>
						</label>
					{/each}
				</div>
				<p class="mt-1 text-sm font-semibold" aria-hidden="true">
					{shown ? m.words[shown as 1 | 2 | 3 | 4 | 5] : m.pick}
				</p>
			</fieldset>
			<div class="space-y-1.5">
				<label for="review-comment" class="text-sm font-medium">
					{m.comment} <span class="font-normal text-muted-foreground">({m.optional})</span>
				</label>
				<textarea
					id="review-comment"
					name="comment"
					bind:value={comment}
					rows={4}
					maxlength={1000}
					placeholder={m.commentPlaceholder}
					class="w-full rounded-lg border bg-card px-3 py-2 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm"
				></textarea>
				<p class="text-xs text-muted-foreground">{m.nameNote}</p>
			</div>
			<Button type="submit" class="h-11 w-full md:h-10" disabled={busy || !rating}>
				{#if busy}<LoaderCircle class="animate-spin" aria-hidden="true" />{m.sending}
				{:else}{item?.review ? m.save : m.send}{/if}
			</Button>
		</form>
	</Dialog.Content>
</Dialog.Root>
