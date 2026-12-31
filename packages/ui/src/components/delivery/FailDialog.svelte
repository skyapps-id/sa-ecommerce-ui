<script lang="ts">
	import { createMutation } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import type { StopFailReason, Trip, TripStop } from '@sa-ecommerce/api';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import { Textarea } from '#lib/components/ui/textarea/index.js';
	import { api, errorMessage } from '#lib/api.js';
	import { t } from '#lib/i18n/locale.svelte.js';

	interface Props {
		open: boolean;
		tripId: string;
		stop: TripStop;
		onDone: (t: Trip) => void;
		onStale: () => void;
	}
	let { open = $bindable(), tripId, stop, onDone, onStale }: Props = $props();
	const m = $derived(t());
	const mf = $derived(m.delivery.drive.fail);

	const reasons: StopFailReason[] = [
		'not_home',
		'unreachable',
		'wrong_address',
		'refused',
		'other'
	];
	let reason = $state<StopFailReason>('not_home');
	let note = $state('');
	let touched = $state(false);
	const missing = $derived(reason === 'other' && !note.trim());

	$effect(() => {
		if (!open) return;
		reason = 'not_home';
		note = '';
		touched = false;
	});

	const save = createMutation(() => ({
		mutationFn: () => api.admin.delivery.fail(tripId, stop.id, { reason, note: note.trim() }),
		onSuccess: (trip) => {
			toast.success(mf.done);
			open = false;
			onDone(trip);
		},
		onError: (e) => {
			toast.error(errorMessage(e));
			onStale();
		}
	}));
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="max-h-[90dvh] overflow-y-auto sm:max-w-md">
		<Dialog.Header>
			<Dialog.Title>{mf.title}</Dialog.Title>
			<Dialog.Description>{stop.order.contact_name} · {mf.text}</Dialog.Description>
		</Dialog.Header>
		<form
			class="space-y-4"
			novalidate
			onsubmit={(e) => {
				e.preventDefault();
				touched = true;
				if (!missing) save.mutate();
			}}
		>
			<fieldset class="space-y-2">
				<legend class="mb-2 text-sm font-medium">{mf.reason}</legend>
				{#each reasons as r (r)}
					<label
						class="flex min-h-12 cursor-pointer items-center gap-3 rounded-lg border px-3 text-sm transition-colors has-checked:border-primary has-checked:bg-primary/5"
					>
						<input type="radio" value={r} bind:group={reason} class="size-4 accent-primary" />
						{mf.reasons[r]}
					</label>
				{/each}
			</fieldset>
			<div class="space-y-1.5">
				<Label for="fail-note">{mf.note}</Label>
				<Textarea
					id="fail-note"
					bind:value={note}
					rows={2}
					maxlength={250}
					aria-invalid={touched && missing}
					aria-describedby={touched && missing ? 'fail-note-error' : undefined}
				/>
				{#if touched && missing}
					<p id="fail-note-error" class="text-xs text-destructive">{mf.noteRequired}</p>
				{/if}
			</div>
			<Dialog.Footer>
				<Button variant="outline" class="max-sm:h-11" onclick={() => (open = false)}>
					{m.common.cancel}
				</Button>
				<Button type="submit" variant="destructive" class="max-sm:h-11" disabled={save.isPending}>
					{save.isPending ? m.common.saving : mf.confirm}
				</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>
