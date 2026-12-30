<script lang="ts">
	import * as AlertDialog from '#lib/components/ui/alert-dialog/index.js';
	import { t } from '#lib/i18n/locale.svelte.js';

	interface Props {
		open: boolean;
		title: string;
		text: string;
		action: string;
		busy: boolean;
		onConfirm: () => void;
	}
	let { open = $bindable(), title, text, action, busy, onConfirm }: Props = $props();
	const m = $derived(t());
</script>

<AlertDialog.Root bind:open>
	<AlertDialog.Content>
		<AlertDialog.Header>
			<AlertDialog.Title>{title}</AlertDialog.Title>
			<AlertDialog.Description>{text}</AlertDialog.Description>
		</AlertDialog.Header>
		<AlertDialog.Footer>
			<AlertDialog.Cancel>{m.orders.cancelRequest.back}</AlertDialog.Cancel>
			<AlertDialog.Action disabled={busy} onclick={onConfirm}>
				{busy ? m.common.saving : action}
			</AlertDialog.Action>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>
