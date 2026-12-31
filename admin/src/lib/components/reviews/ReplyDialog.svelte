<script lang="ts">
	import { createMutation } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import type { AdminReview } from '@sa-ecommerce/api';
	import * as Dialog from '@sa-ecommerce/ui/components/ui/dialog/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Label } from '@sa-ecommerce/ui/components/ui/label/index.js';
	import { Textarea } from '@sa-ecommerce/ui/components/ui/textarea/index.js';
	import { api, errorMessage } from '@sa-ecommerce/ui/api.js';
	import { t } from '#lib/i18n/locale.svelte.js';

	interface Props {
		/** The review being answered; null keeps the dialog closed. */
		review: AdminReview | null;
		onsaved: () => void;
	}
	let { review = $bindable(), onsaved }: Props = $props();

	const m = $derived(t());
	const mr = $derived(m.reviews);

	let text = $state('');
	$effect(() => {
		if (review) text = review.reply;
	});
	const changed = $derived(text.trim() !== (review?.reply ?? ''));

	const save = createMutation(() => ({
		mutationFn: (id: string) => api.admin.reviews.reply(id, text.trim()),
		onSuccess: (r) => {
			toast.success(r.reply ? mr.replySaved : mr.replyRemoved);
			review = null;
			onsaved();
		},
		onError: (e) => toast.error(errorMessage(e))
	}));

	function submit(e: SubmitEvent) {
		e.preventDefault();
		if (review && changed) save.mutate(review.id);
	}
</script>

<Dialog.Root
	bind:open={
		() => !!review,
		(open) => {
			if (!open) review = null;
		}
	}
>
	<Dialog.Content class="sm:max-w-md">
		<Dialog.Header>
			<Dialog.Title>{mr.replyTitle}</Dialog.Title>
			<Dialog.Description>{mr.replyHelp}</Dialog.Description>
		</Dialog.Header>
		<form class="space-y-4" onsubmit={submit}>
			{#if review?.comment}
				<blockquote
					class="max-h-32 overflow-y-auto rounded-lg bg-muted p-3 text-sm wrap-anywhere whitespace-pre-line"
				>
					{review.comment}
				</blockquote>
			{/if}
			<div class="space-y-1.5">
				<Label for="review-reply">{mr.yourReply}</Label>
				<Textarea id="review-reply" bind:value={text} rows={4} maxlength={1000} />
			</div>
			<Dialog.Footer>
				<Button type="button" variant="outline" onclick={() => (review = null)}>
					{m.common.cancel}
				</Button>
				<Button type="submit" disabled={save.isPending || !changed}>
					{save.isPending ? m.common.saving : m.common.save}
				</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>
