<script lang="ts">
	import { createMutation } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import type { AdminOrder, ShipmentStep } from '@sa-ecommerce/api';
	import * as Dialog from '@sa-ecommerce/ui/components/ui/dialog/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { Label } from '@sa-ecommerce/ui/components/ui/label/index.js';
	import { api, errorMessage } from '@sa-ecommerce/ui/api.js';
	import { nextShipmentStep, SHIPMENT_STEPS } from '#lib/orders.js';
	import { t } from '#lib/i18n/locale.svelte.js';

	interface Props {
		open: boolean;
		order: AdminOrder;
		onDone: (o: AdminOrder) => void;
	}

	let { open = $bindable(), order, onDone }: Props = $props();

	const m = $derived(t());
	const mt = $derived(m.orders.track);

	let status = $state<ShipmentStep>('picked_up');
	let location = $state('');
	let note = $state('');

	$effect(() => {
		if (!open) return;
		status = nextShipmentStep(order.shipment?.events[0]?.status);
		location = '';
		note = '';
	});

	const save = createMutation(() => ({
		mutationFn: () =>
			api.admin.orders.track(order.order_no, {
				status,
				location: location.trim(),
				note: note.trim()
			}),
		onSuccess: (o) => {
			toast.success(mt.done);
			open = false;
			onDone(o);
		},
		onError: (e) => toast.error(errorMessage(e))
	}));

	function submit(event: SubmitEvent) {
		event.preventDefault();
		if (!save.isPending) save.mutate();
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="sm:max-w-md">
		<form onsubmit={submit} class="space-y-4">
			<Dialog.Header>
				<Dialog.Title>{mt.title}</Dialog.Title>
				<Dialog.Description>{mt.text}</Dialog.Description>
			</Dialog.Header>

			<fieldset class="space-y-2">
				<legend class="sr-only">{mt.step}</legend>
				{#each SHIPMENT_STEPS as s (s)}
					<label
						class="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border px-3 text-sm font-medium has-checked:border-primary has-checked:bg-primary/5 has-focus-visible:ring-2 has-focus-visible:ring-ring"
					>
						<input
							type="radio"
							name="shipment-step"
							value={s}
							bind:group={status}
							class="size-4 accent-primary"
						/>
						{mt.steps[s]}
					</label>
				{/each}
			</fieldset>

			<div class="space-y-1.5">
				<Label for="step-location">{mt.location}</Label>
				<Input
					id="step-location"
					bind:value={location}
					maxlength={120}
					placeholder={mt.locationPlaceholder}
				/>
			</div>
			<div class="space-y-1.5">
				<Label for="step-note">{mt.note}</Label>
				<Input id="step-note" bind:value={note} maxlength={300} placeholder={mt.notePlaceholder} />
			</div>

			<Dialog.Footer>
				<Button type="button" variant="outline" onclick={() => (open = false)}>
					{m.common.cancel}
				</Button>
				<Button type="submit" disabled={save.isPending}>
					{save.isPending ? m.common.saving : m.common.save}
				</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>
