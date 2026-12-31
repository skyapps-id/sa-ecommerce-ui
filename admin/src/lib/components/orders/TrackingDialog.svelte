<script lang="ts">
	import { createMutation } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import type { AdminOrder } from '@sa-ecommerce/api';
	import * as Dialog from '@sa-ecommerce/ui/components/ui/dialog/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { Label } from '@sa-ecommerce/ui/components/ui/label/index.js';
	import { api, errorMessage, fieldErrors } from '@sa-ecommerce/ui/api.js';
	import { cleanTracking, needsTracking, TRACKING_PATTERN } from '#lib/orders.js';
	import { t } from '#lib/i18n/locale.svelte.js';

	interface Props {
		open: boolean;
		order: AdminOrder;
		/** ship hands the order to the courier; edit corrects the tracking number. */
		mode: 'ship' | 'edit';
		onDone: (o: AdminOrder) => void;
	}

	let { open = $bindable(), order, mode, onDone }: Props = $props();

	const m = $derived(t());
	const mo = $derived(m.orders);

	let tracking = $state('');
	let note = $state('');
	let touched = $state(false);
	let serverError = $state('');

	$effect(() => {
		if (!open) return;
		tracking =
			mode === 'edit'
				? (order.shipment?.tracking_no ?? '')
				: order.courier?.status === 'booked'
					? order.courier.tracking_no
					: '';
		note = '';
		touched = false;
		serverError = '';
	});

	const required = $derived(needsTracking(order));
	const cleaned = $derived(cleanTracking(tracking));
	const error = $derived.by(() => {
		if (serverError) return serverError;
		if (!touched) return '';
		if (!cleaned) return required ? mo.trackingRequired : '';
		return TRACKING_PATTERN.test(cleaned) ? '' : mo.trackingInvalid;
	});

	const save = createMutation(() => ({
		mutationFn: () =>
			mode === 'ship'
				? api.admin.orders.ship(order.order_no, { tracking_no: cleaned, note: note.trim() })
				: api.admin.orders.updateTracking(order.order_no, cleaned),
		onSuccess: (o) => {
			toast.success(mode === 'ship' ? mo.done.ship : mo.done.edit_tracking);
			open = false;
			onDone(o);
		},
		onError: (e) => {
			const f = fieldErrors(e);
			if (f.tracking_no) serverError = mo.trackingInvalid;
			else toast.error(errorMessage(e));
		}
	}));

	function submit(event: SubmitEvent) {
		event.preventDefault();
		touched = true;
		serverError = '';
		if (!error) save.mutate();
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="sm:max-w-md">
		<form onsubmit={submit} class="space-y-4" novalidate>
			<Dialog.Header>
				<Dialog.Title>{mode === 'ship' ? mo.shipTitle : mo.editTrackingTitle}</Dialog.Title>
				<Dialog.Description>
					{mo.shipText(`${order.courier_name} · ${order.service_name}`)}
				</Dialog.Description>
			</Dialog.Header>

			<div class="space-y-1.5">
				<Label for="tracking-no">{required ? mo.trackingNo : mo.trackingOptional}</Label>
				<Input
					id="tracking-no"
					bind:value={tracking}
					maxlength={60}
					autocomplete="off"
					autocapitalize="characters"
					spellcheck={false}
					class="font-mono uppercase"
					aria-invalid={!!error}
					aria-describedby="tracking-help"
					oninput={() => (serverError = '')}
					onblur={() => (touched = true)}
				/>
				<p
					id="tracking-help"
					class="text-xs {error ? 'text-destructive' : 'text-muted-foreground'}"
					aria-live="polite"
				>
					{error || mo.trackingHelp}
				</p>
			</div>

			{#if mode === 'ship'}
				<div class="space-y-1.5">
					<Label for="ship-note">{mo.shipNote}</Label>
					<Input id="ship-note" bind:value={note} maxlength={300} />
				</div>
			{/if}

			<Dialog.Footer>
				<Button type="button" variant="outline" onclick={() => (open = false)}>
					{m.common.cancel}
				</Button>
				<Button type="submit" disabled={save.isPending}>
					{save.isPending ? m.common.saving : mode === 'ship' ? mo.actions.ship : m.common.save}
				</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>
