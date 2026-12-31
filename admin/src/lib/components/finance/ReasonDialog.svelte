<script lang="ts">
	import { toast } from 'svelte-sonner';
	import * as Dialog from '@sa-ecommerce/ui/components/ui/dialog/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Label } from '@sa-ecommerce/ui/components/ui/label/index.js';
	import { Textarea } from '@sa-ecommerce/ui/components/ui/textarea/index.js';
	import { errorMessage } from '@sa-ecommerce/ui/api.js';
	import { t } from '#lib/i18n/locale.svelte.js';

	interface Props {
		open: boolean;
		title: string;
		body: string;
		action: string;
		onconfirm: (reason: string) => Promise<unknown>;
		maxlength?: number;
	}
	let { open = $bindable(), title, body, action, onconfirm, maxlength = 500 }: Props = $props();
	const m = $derived(t());

	let reason = $state('');
	let busy = $state(false);
	$effect(() => {
		if (open) reason = '';
	});

	async function submit(e: SubmitEvent) {
		e.preventDefault();
		busy = true;
		try {
			await onconfirm(reason.trim());
			open = false;
		} catch (err) {
			toast.error(errorMessage(err));
		} finally {
			busy = false;
		}
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="sm:max-w-md">
		<Dialog.Header>
			<Dialog.Title>{title}</Dialog.Title>
			<Dialog.Description>{body}</Dialog.Description>
		</Dialog.Header>
		<form class="space-y-4" onsubmit={submit}>
			<div class="space-y-1.5">
				<Label for="reason-text">{m.finance.reason}</Label>
				<Textarea id="reason-text" bind:value={reason} rows={2} {maxlength} required />
			</div>
			<Dialog.Footer>
				<Button type="button" variant="outline" onclick={() => (open = false)}>
					{m.common.cancel}
				</Button>
				<Button type="submit" variant="destructive" disabled={busy || !reason.trim()}>
					{action}
				</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>
