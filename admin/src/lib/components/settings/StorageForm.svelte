<script lang="ts">
	import { createQuery, useQueryClient } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import { beforeNavigate } from '$app/navigation';
	import CircleCheckIcon from '@lucide/svelte/icons/circle-check';
	import CircleXIcon from '@lucide/svelte/icons/circle-x';
	import FolderSyncIcon from '@lucide/svelte/icons/folder-sync';
	import HardDriveIcon from '@lucide/svelte/icons/hard-drive';
	import LoaderCircleIcon from '@lucide/svelte/icons/loader-circle';
	import PlugZapIcon from '@lucide/svelte/icons/plug-zap';
	import type { Provider, ProviderList, ProviderTest } from '@sa-ecommerce/api';
	import ProviderFields from './ProviderFields.svelte';
	import SettingsCard from './SettingsCard.svelte';
	import * as AlertDialog from '@sa-ecommerce/ui/components/ui/alert-dialog/index.js';
	import { Badge } from '@sa-ecommerce/ui/components/ui/badge/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Skeleton } from '@sa-ecommerce/ui/components/ui/skeleton/index.js';
	import { api, ApiError, errorMessage, fieldErrors } from '@sa-ecommerce/ui/api.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import { providerInput, storageRefusal } from '#lib/integrations.js';

	const m = $derived(t());
	const ms = $derived(m.storage);
	const mi = $derived(m.integrations);
	const queryClient = useQueryClient();

	const KEY = ['storage', 'providers'];
	const listQ = createQuery(() => ({
		queryKey: KEY,
		queryFn: () => api.admin.storage.providers()
	}));
	// The job that moves images is the one job of the data page; without a
	// backup folder on the server there is none.
	const JOB = ['data', 'backups'];
	const jobQ = createQuery(() => ({
		queryKey: JOB,
		queryFn: () => api.admin.data.backups(),
		refetchInterval: (q) => (q.state.data?.job?.status === 'running' ? 1500 : false)
	}));
	const moving = $derived(jobQ.data?.job?.status === 'running');
	const job = $derived(jobQ.data?.job?.kind === 'images' ? jobQ.data.job : null);

	const canStore = $derived(listQ.data?.can_store_keys ?? false);
	const list = $derived(listQ.data?.list ?? []);
	const active = $derived(list.find((p) => p.used_for.length > 0));
	// Without an account every image is here already.
	const canMove = $derived(!!jobQ.data && list.some((p) => p.configured));

	/** The place picked; empty is this server, null is not picked yet. */
	let picked = $state<string | null>(null);
	const place = $derived(picked ?? active?.id ?? '');
	const provider = $derived(list.find((p) => p.id === place));
	const inUse = $derived(place === (active?.id ?? ''));

	let values = $state<Record<string, string>>({});
	let secrets = $state<Record<string, string>>({});
	let errors = $state<Record<string, string>>({});
	let result = $state<ProviderTest | null>(null);
	let busy = $state<'save' | 'test' | 'disconnect' | null>(null);
	let disconnecting = $state(false);

	// What was typed is kept until another place is picked or it is saved.
	let filledFrom: Provider | undefined;
	function fill(p: Provider | undefined) {
		filledFrom = p;
		values = { ...p?.values };
		secrets = {};
		errors = {};
		result = null;
	}
	$effect.pre(() => {
		if (provider?.id !== filledFrom?.id) fill(provider);
	});

	const typed = $derived(
		!!provider &&
			(Object.values(secrets).some((v) => v.trim()) ||
				provider.fields.some(
					(f) => !f.secret && (values[f.key] ?? '') !== (provider.values[f.key] ?? '')
				))
	);
	const dirty = $derived(!inUse || typed);

	const nameOf = (p: Provider) => (p.id === 's3compatible' ? ms.other : p.name);
	const options = $derived([
		{ id: '', name: ms.here, about: ms.hereAbout },
		...list.map((p) => ({ id: p.id, name: nameOf(p), about: ms.about[p.id] ?? '' }))
	]);

	async function run(what: 'save' | 'test' | 'disconnect', action: () => Promise<void>) {
		busy = what;
		errors = {};
		result = null;
		try {
			await action();
		} catch (e) {
			if (e instanceof ApiError && e.code === 'STORAGE_REFUSED') {
				result = { ok: false, reason: fieldErrors(e).connection ?? '' };
				return;
			}
			errors = fieldErrors(e);
			if (Object.keys(errors).length === 0) toast.error(errorMessage(e));
		} finally {
			busy = null;
		}
	}

	function apply(data: ProviderList) {
		queryClient.setQueryData(KEY, data);
		void queryClient.invalidateQueries({ queryKey: JOB });
		picked = null;
		fill(data.list.find((p) => p.used_for.length > 0));
	}

	const save = () =>
		run('save', async () => {
			const p = provider;
			apply(
				p
					? await api.admin.storage.save(p.id, providerInput(values, secrets))
					: await api.admin.storage.useServer()
			);
			toast.success(ms.saved(p ? nameOf(p) : ms.here));
		});

	const test = () =>
		run('test', async () => {
			if (provider)
				result = await api.admin.storage.test(provider.id, providerInput(values, secrets));
		});

	const disconnect = () =>
		run('disconnect', async () => {
			if (!provider) return;
			const name = nameOf(provider);
			apply(await api.admin.storage.disconnect(provider.id));
			toast.success(mi.disconnected(name));
		}).finally(() => (disconnecting = false));

	const target = $derived(active ? nameOf(active) : ms.here.toLowerCase());
	const count = (n: number) => n.toLocaleString(locale.current === 'id' ? 'id-ID' : 'en-US');

	let asking = $state(false);
	async function move() {
		asking = false;
		try {
			await api.admin.data.moveImages();
		} catch (e) {
			toast.error(errorMessage(e));
		} finally {
			void queryClient.invalidateQueries({ queryKey: JOB });
		}
	}

	beforeNavigate(({ cancel, type }) => {
		if (dirty && !busy && (type === 'leave' || !confirm(m.settings.leave))) cancel();
	});
</script>

<SettingsCard id="sec-storage" icon={HardDriveIcon} title={ms.title} help={ms.help}>
	{#if listQ.isError}
		<p class="text-sm text-destructive">{errorMessage(listQ.error)}</p>
		<Button variant="outline" size="sm" class="mt-3" onclick={() => listQ.refetch()}>
			{m.common.retry}
		</Button>
	{:else if !listQ.data}
		<Skeleton class="h-40 w-full" />
	{:else}
		<form
			class="space-y-5"
			autocomplete="off"
			novalidate
			onsubmit={(e) => {
				e.preventDefault();
				void save();
			}}
		>
			<fieldset disabled={!!busy}>
				<legend class="sr-only">{ms.title}</legend>
				<div class="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
					{#each options as o (o.id)}
						<label
							class="flex cursor-pointer items-start gap-3 rounded-lg border p-3 text-sm transition-colors hover:bg-muted/50 has-checked:border-primary has-checked:bg-primary/5 has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
						>
							<input
								type="radio"
								name="storage-place"
								class="mt-0.5 size-4 shrink-0 accent-primary outline-none"
								value={o.id}
								checked={place === o.id}
								onchange={() => (picked = o.id)}
							/>
							<span class="min-w-0 flex-1">
								<span class="block font-medium">{o.name}</span>
								<span class="text-xs text-muted-foreground">{o.about}</span>
							</span>
							{#if o.id === (active?.id ?? '')}
								<Badge variant="success">{ms.inUse}</Badge>
							{/if}
						</label>
					{/each}
				</div>
			</fieldset>

			{#if provider}
				{#if !canStore || provider.unreadable}
					<p class="rounded-md bg-warning/10 px-3 py-2 text-sm text-warning-text">
						{canStore ? mi.unreadableHelp : mi.secretMissing}
					</p>
				{/if}
				<div class="border-t pt-5">
					<ProviderFields {provider} bind:values bind:secrets {errors} />
				</div>
				<div class="space-y-1.5 rounded-lg bg-muted/50 p-4 text-sm">
					<p class="font-medium">{ms.guideTitle}</p>
					<ul class="list-disc space-y-1 pl-5 text-muted-foreground">
						{#each ms.guides[provider.id] ?? [] as line (line)}<li>{line}</li>{/each}
						<li>{ms.notInBackup}</li>
					</ul>
				</div>
			{:else}
				<p class="text-sm text-warning-text">{ms.hereRisk}</p>
			{/if}

			<div aria-live="polite" class="empty:hidden">
				{#if result}
					<p
						class="flex items-start gap-2 text-sm {result.ok
							? 'text-success-text'
							: 'text-destructive'}"
					>
						{#if result.ok}
							<CircleCheckIcon class="mt-0.5 size-4 shrink-0" aria-hidden="true" />{ms.testOk}
						{:else}
							<CircleXIcon class="mt-0.5 size-4 shrink-0" aria-hidden="true" />
							{result.reason ? storageRefusal(result.reason, ms) : mi.testNoAnswer}
						{/if}
					</p>
				{/if}
			</div>

			{#if provider || dirty}
				<div class="flex flex-wrap items-center justify-end gap-2 border-t pt-4">
					{#if provider && !inUse && (provider.configured || provider.unreadable)}
						<Button
							variant="ghost"
							class="mr-auto text-destructive hover:text-destructive"
							disabled={!!busy}
							onclick={() => (disconnecting = true)}
						>
							{mi.disconnect}
						</Button>
					{/if}
					{#if dirty}
						<Button
							variant="ghost"
							disabled={!!busy}
							onclick={() => {
								picked = null;
								fill(active);
							}}
						>
							{m.settings.discard}
						</Button>
					{/if}
					{#if provider}
						<Button variant="outline" disabled={!!busy} onclick={test}>
							<PlugZapIcon aria-hidden="true" />{busy === 'test' ? mi.testing : mi.test}
						</Button>
					{/if}
					<Button
						type="submit"
						class="min-w-28"
						disabled={!!busy || !dirty || (!!provider && !canStore)}
					>
						{busy === 'save' ? m.common.saving : inUse ? m.common.save : ms.use}
					</Button>
				</div>
			{/if}
		</form>

		{#if canMove}
			<div class="mt-5 rounded-lg bg-muted/50 p-4 text-sm">
				<div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
					<div>
						<h3 class="font-medium">{ms.moveTitle}</h3>
						<p class="text-muted-foreground">{ms.moveHelp(target)}</p>
					</div>
					<Button
						variant="outline"
						class="shrink-0 self-start sm:self-auto"
						disabled={dirty || moving}
						onclick={() => (asking = true)}
					>
						<FolderSyncIcon aria-hidden="true" />{ms.move}
					</Button>
				</div>
				{#if job}
					<div role="status" class="mt-3 border-t pt-3">
						{#if job.status === 'running'}
							<p class="flex items-center gap-2">
								<LoaderCircleIcon
									class="size-4 shrink-0 text-primary motion-safe:animate-spin"
									aria-hidden="true"
								/>
								{ms.moving(count(job.images?.done ?? 0), count(job.images?.total ?? 0))}
							</p>
						{:else if job.status === 'done'}
							<p class="flex items-center gap-2">
								<CircleCheckIcon class="size-4 shrink-0 text-success-text" aria-hidden="true" />
								{ms.moved(count(job.images?.done ?? 0))}
							</p>
							{#if job.images?.missing}
								<p class="mt-1 pl-6 text-warning-text">
									{ms.moveMissing(count(job.images.missing))}
								</p>
							{/if}
						{:else}
							<p class="flex items-center gap-2">
								<CircleXIcon class="size-4 shrink-0 text-destructive" aria-hidden="true" />
								{ms.moveFailed}
							</p>
						{/if}
					</div>
				{/if}
			</div>
		{/if}
	{/if}
</SettingsCard>

<AlertDialog.Root bind:open={asking}>
	<AlertDialog.Content>
		<AlertDialog.Header>
			<AlertDialog.Title>{ms.moveConfirmTitle(target)}</AlertDialog.Title>
			<AlertDialog.Description>{ms.moveConfirmBody}</AlertDialog.Description>
		</AlertDialog.Header>
		<AlertDialog.Footer>
			<AlertDialog.Cancel>{m.common.cancel}</AlertDialog.Cancel>
			<AlertDialog.Action onclick={move}>{ms.move}</AlertDialog.Action>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>

{#if provider}
	<AlertDialog.Root bind:open={disconnecting}>
		<AlertDialog.Content>
			<AlertDialog.Header>
				<AlertDialog.Title>{mi.disconnectTitle(nameOf(provider))}</AlertDialog.Title>
				<AlertDialog.Description>{ms.disconnectBody}</AlertDialog.Description>
			</AlertDialog.Header>
			<AlertDialog.Footer>
				<AlertDialog.Cancel>{m.common.cancel}</AlertDialog.Cancel>
				<AlertDialog.Action variant="destructive" disabled={!!busy} onclick={disconnect}>
					{mi.disconnect}
				</AlertDialog.Action>
			</AlertDialog.Footer>
		</AlertDialog.Content>
	</AlertDialog.Root>
{/if}
