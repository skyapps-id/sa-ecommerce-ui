<script lang="ts">
	import { createMutation, createQuery } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import { untrack } from 'svelte';
	import BanknoteIcon from '@lucide/svelte/icons/banknote';
	import CameraIcon from '@lucide/svelte/icons/camera';
	import CircleCheckIcon from '@lucide/svelte/icons/circle-check';
	import ExternalLinkIcon from '@lucide/svelte/icons/external-link';
	import FlaskConicalIcon from '@lucide/svelte/icons/flask-conical';
	import QrCodeIcon from '@lucide/svelte/icons/qr-code';
	import { parseRupiahInput, type DoorPayment, type Trip, type TripStop } from '@sa-ecommerce/api';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import { Textarea } from '#lib/components/ui/textarea/index.js';
	import { api, errorMessage } from '#lib/api.js';
	import { changeFor, likelyCash } from '#lib/delivery.js';
	import { formatRupiah } from '#lib/format.js';
	import { t } from '#lib/i18n/locale.svelte.js';
	import { shrinkPhoto } from '#lib/photo.js';
	import QrCode from './QrCode.svelte';

	interface Props {
		open: boolean;
		tripId: string;
		stop: TripStop;
		onDone: (t: Trip) => void;
		onStale: () => void;
	}
	let { open = $bindable(), tripId, stop, onDone, onStale }: Props = $props();
	const m = $derived(t());
	const ma = $derived(m.delivery.drive.arrive);

	let receiver = $state('');
	let note = $state('');
	let photo = $state('');
	let received = $state('');
	let method = $state<'cash' | 'qris'>('cash');
	let touched = $state(false);
	let uploading = $state(false);
	let fileInput = $state<HTMLInputElement>();

	let code = $state<DoorPayment | null>(null);
	let codeError = $state('');
	let codeLoading = $state(false);
	let now = $state(Date.now());

	/** What this stop still owes when the dialog opens; it may be paid with QRIS after. */
	let due = $state('0');

	$effect(() => {
		if (!open) return;
		untrack(() => {
			receiver = stop.order.address?.recipient_name ?? stop.order.contact_name;
			note = photo = received = codeError = '';
			method = 'cash';
			touched = false;
			code = null;
			due = stop.order.cod_due;
		});
	});

	// While a code is shown, look whether it was paid.
	const waiting = $derived(open && method === 'qris' && !!code);
	const tripQ = createQuery(() => ({
		queryKey: ['trips', 'detail', tripId],
		queryFn: () => api.admin.delivery.get(tripId),
		enabled: waiting,
		refetchInterval: 3000
	}));
	const paid = $derived(
		Number(due) > 0 &&
			Number((tripQ.data?.stops.find((s) => s.id === stop.id) ?? stop).order.cod_due) === 0
	);
	$effect(() => {
		if (!waiting) return;
		const timer = setInterval(() => (now = Date.now()), 1000);
		return () => clearInterval(timer);
	});
	const expired = $derived(!!code && !paid && Date.parse(code.expires_at) <= now);

	async function loadCode() {
		codeLoading = true;
		codeError = '';
		code = null;
		now = Date.now();
		try {
			code = await api.admin.delivery.qris(tripId, stop.id);
		} catch (e) {
			codeError = errorMessage(e);
		} finally {
			codeLoading = false;
		}
	}

	function choose(next: 'cash' | 'qris') {
		method = next;
		if (next === 'qris' && !code && !codeLoading) void loadCode();
	}

	const owes = $derived(Number(due) > 0 && !paid);
	const cash = $derived(owes && method === 'cash');
	const amount = $derived(parseRupiahInput(received) ?? '');
	const change = $derived(changeFor(due, amount));
	const notes = $derived([Number(due), ...likelyCash(Number(due))]);
	const blocked = $derived((owes && method === 'qris') || (cash && !!amount && change < 0));
	const noReceiver = $derived(!receiver.trim());

	async function onPhoto(e: Event) {
		const input = e.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		input.value = '';
		if (!file) return;
		uploading = true;
		try {
			let small: File;
			try {
				small = await shrinkPhoto(file);
			} catch {
				toast.error(ma.photoFailed);
				return;
			}
			photo = (await api.admin.uploads.image(small)).url;
		} catch (err) {
			toast.error(errorMessage(err));
		} finally {
			uploading = false;
		}
	}

	const save = createMutation(() => ({
		mutationFn: () =>
			api.admin.delivery.arrive(tripId, stop.id, {
				receiver_name: receiver.trim(),
				note: note.trim(),
				photo_url: photo,
				payment: cash ? 'cash' : ''
			}),
		onSuccess: (trip) => {
			toast.success(ma.done);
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
	<Dialog.Content class="max-h-[92dvh] overflow-y-auto sm:max-w-md">
		<Dialog.Header>
			<Dialog.Title>{ma.title}</Dialog.Title>
			<Dialog.Description>
				{stop.order.contact_name} · <span class="font-mono">{stop.order.order_no}</span>
			</Dialog.Description>
		</Dialog.Header>
		<form
			class="space-y-4"
			novalidate
			onsubmit={(e) => {
				e.preventDefault();
				touched = true;
				if (!noReceiver && !blocked && !uploading) save.mutate();
			}}
		>
			{#if Number(due) > 0}
				<section class="space-y-3 rounded-xl border p-3" aria-label={ma.payment}>
					<div class="flex items-baseline justify-between gap-3">
						<p class="text-sm text-muted-foreground">{ma.amountDue}</p>
						<p class="text-title font-bold tracking-tight tabular-nums">{formatRupiah(due)}</p>
					</div>
					{#if paid}
						<p
							class="flex items-center gap-2 rounded-lg bg-success/10 px-3 py-3 font-medium text-success-text"
							role="status"
						>
							<CircleCheckIcon class="size-5" aria-hidden="true" />{ma.paid}
						</p>
					{:else}
						<div class="grid grid-cols-2 gap-2">
							{#each [{ v: 'cash', Icon: BanknoteIcon, label: ma.cash }, { v: 'qris', Icon: QrCodeIcon, label: ma.qris }] as const as o (o.v)}
								<label
									class="flex h-12 cursor-pointer items-center justify-center gap-2 rounded-lg border text-sm font-medium transition-colors has-checked:border-primary has-checked:bg-primary/5 has-checked:text-primary has-focus-visible:ring-2 has-focus-visible:ring-ring"
								>
									<input
										type="radio"
										name="door-payment"
										class="sr-only"
										checked={method === o.v}
										onchange={() => choose(o.v)}
									/>
									<o.Icon class="size-5" aria-hidden="true" />{o.label}
								</label>
							{/each}
						</div>
						{#if method === 'cash'}
							<div class="space-y-1.5">
								<Label for="door-received">{ma.received}</Label>
								<Input
									id="door-received"
									bind:value={received}
									inputmode="numeric"
									placeholder={formatRupiah(due)}
									class="h-12 text-right text-base font-semibold tabular-nums"
									aria-invalid={!!amount && change < 0}
									aria-describedby="door-change"
								/>
								<!-- What people usually hand over, so nothing has to be typed. -->
								<div class="flex gap-2">
									{#each notes as n (n)}
										<Button
											variant="outline"
											class="h-11 min-w-0 flex-1 px-1 text-note! tabular-nums aria-pressed:border-primary aria-pressed:bg-primary/5 aria-pressed:text-primary"
											aria-pressed={amount === String(n)}
											onclick={() => (received = String(n))}
										>
											{n === Number(due) ? ma.exact : formatRupiah(String(n))}
										</Button>
									{/each}
								</div>
								<p
									id="door-change"
									class="flex min-h-6 items-baseline justify-between"
									aria-live="polite"
								>
									{#if amount && change < 0}
										<span class="text-sm text-destructive">
											{ma.short(formatRupiah(String(-change)))}
										</span>
									{:else if amount}
										<span class="text-sm text-muted-foreground">{ma.change}</span>
										<span class="text-lg font-semibold tabular-nums">
											{formatRupiah(String(change))}
										</span>
									{/if}
								</p>
							</div>
						{:else if codeLoading}
							<Skeleton class="mx-auto size-60 rounded-lg" />
							<p class="text-center text-sm text-muted-foreground" role="status">{ma.loadingQr}</p>
						{:else if code && !expired}
							<QrCode text={code.qr} label={ma.qris} class="mx-auto size-60" />
							<div class="text-center text-sm">
								<p>{code.kind === 'link' ? ma.scanLink : ma.scan}</p>
								<p class="mt-1 animate-pulse text-muted-foreground" role="status">{ma.waiting}</p>
							</div>
							{#if code.simulator_url}
								<div class="space-y-2 rounded-lg border border-dashed bg-muted/50 p-3 text-sm">
									<p class="flex items-start gap-2">
										<FlaskConicalIcon class="mt-0.5 size-4 shrink-0" aria-hidden="true" />
										<span><strong class="font-semibold">{ma.testMode}</strong> {ma.testText}</span>
									</p>
									<Button
										href={code.simulator_url}
										target="_blank"
										rel="noopener"
										variant="outline"
										class="h-11 w-full bg-card"
									>
										<ExternalLinkIcon aria-hidden="true" />{ma.openSimulator}
									</Button>
								</div>
							{/if}
							<Button variant="ghost" class="h-11 w-full" onclick={loadCode}>
								{ma.reloadCode}
							</Button>
						{:else}
							<p class="text-sm text-destructive" role="alert">{codeError || ma.expired}</p>
							<Button variant="outline" class="h-11 w-full" onclick={loadCode}>{ma.newCode}</Button>
						{/if}
					{/if}
				</section>
			{/if}

			<div class="space-y-1.5">
				<Label for="door-receiver">{ma.receiver}</Label>
				<Input
					id="door-receiver"
					bind:value={receiver}
					maxlength={100}
					class="h-11"
					aria-invalid={touched && noReceiver}
					aria-describedby={touched && noReceiver ? 'door-receiver-error' : undefined}
				/>
				{#if touched && noReceiver}
					<p id="door-receiver-error" class="text-xs text-destructive">{ma.receiverRequired}</p>
				{/if}
			</div>

			<div class="space-y-1.5">
				<span class="text-sm leading-none font-medium">{ma.photo}</span>
				<div class="flex items-center gap-3">
					{#if photo}
						<img src={photo} alt="" class="size-16 rounded-lg border object-cover" />
					{/if}
					<Button
						variant="outline"
						class="h-11 flex-1"
						disabled={uploading}
						onclick={() => fileInput?.click()}
					>
						<CameraIcon aria-hidden="true" />
						{uploading ? ma.uploading : photo ? ma.retake : ma.takePhoto}
					</Button>
				</div>
				<input
					bind:this={fileInput}
					type="file"
					accept="image/*"
					capture="environment"
					class="hidden"
					tabindex="-1"
					onchange={onPhoto}
				/>
			</div>

			<div class="space-y-1.5">
				<Label for="door-note">{ma.note}</Label>
				<Textarea id="door-note" bind:value={note} rows={2} maxlength={300} />
			</div>

			<!-- Stays in reach while the form scrolls. -->
			<div
				class="sheet-foot sticky -bottom-6 -mx-6 -mb-6 border-t bg-popover px-6 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]"
			>
				<Button
					type="submit"
					class="h-12 w-full text-base"
					disabled={save.isPending || blocked || uploading}
				>
					{save.isPending ? m.common.saving : cash ? ma.confirmCash(formatRupiah(due)) : ma.confirm}
				</Button>
			</div>
		</form>
	</Dialog.Content>
</Dialog.Root>
