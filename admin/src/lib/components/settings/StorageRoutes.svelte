<script lang="ts">
	import { createMutation, createQuery, useQueryClient } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import { beforeNavigate } from '$app/navigation';
	import CircleCheckIcon from '@lucide/svelte/icons/circle-check';
	import CircleXIcon from '@lucide/svelte/icons/circle-x';
	import FolderSyncIcon from '@lucide/svelte/icons/folder-sync';
	import HardDriveIcon from '@lucide/svelte/icons/hard-drive';
	import LoaderCircleIcon from '@lucide/svelte/icons/loader-circle';
	import type { StorageRoutes } from '@sa-ecommerce/api';
	import RoutesFooter from './RoutesFooter.svelte';
	import SettingsCard from './SettingsCard.svelte';
	import * as AlertDialog from '@sa-ecommerce/ui/components/ui/alert-dialog/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Label } from '@sa-ecommerce/ui/components/ui/label/index.js';
	import { Skeleton } from '@sa-ecommerce/ui/components/ui/skeleton/index.js';
	import { api, ApiError, errorMessage, fieldErrors } from '@sa-ecommerce/ui/api.js';
	import { STORAGE_NAMES } from '#lib/data.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import { choices, storageRefusal } from '#lib/integrations.js';
	import { nativeSelect } from '#lib/stock.js';

	const m = $derived(t());
	const ms = $derived(m.storage);
	const queryClient = useQueryClient();
	const key = ['storage', 'routes'];

	const providersQ = createQuery(() => ({
		queryKey: ['storage', 'providers'],
		queryFn: () => api.admin.storage.providers()
	}));
	const routesQ = createQuery(() => ({
		queryKey: key,
		queryFn: () => api.admin.storage.routes()
	}));
	// The job that moves images is the one job of the data page; without a
	// backup folder on the server there is none.
	const JOB = ['data', 'backups'];
	const jobQ = createQuery(() => ({
		queryKey: JOB,
		queryFn: () => api.admin.data.backups(),
		refetchInterval: (q) => (q.state.data?.job?.status === 'running' ? 1500 : false)
	}));
	const loaded = $derived.by(() => {
		const [routes, routesError] = [routesQ.data, routesQ.error];
		const [list, listError] = [providersQ.data?.list, providersQ.error];
		return { routes, list, error: routesError ?? listError };
	});
	const canMove = $derived(!!jobQ.data);
	const busy = $derived(jobQ.data?.job?.status === 'running');
	const job = $derived(jobQ.data?.job?.kind === 'images' ? jobQ.data.job : null);

	let form = $state<StorageRoutes | null>(null);
	let loadedFrom: StorageRoutes | undefined;
	$effect(() => {
		const r = loaded.routes;
		if (r && r !== loadedFrom) {
			loadedFrom = r;
			form = { ...r };
		}
	});
	const dirty = $derived(
		!!form &&
			!!loaded.routes &&
			(form.images !== loaded.routes.images || form.backups !== loaded.routes.backups)
	);
	let refusal = $state('');

	const save = createMutation(() => ({
		mutationFn: (f: StorageRoutes) => api.admin.storage.saveRoutes(f),
		onMutate: () => {
			refusal = '';
		},
		onSuccess: (data) => {
			queryClient.setQueryData(key, data);
			void queryClient.invalidateQueries({ queryKey: ['storage', 'providers'] });
			void queryClient.invalidateQueries({ queryKey: JOB });
			toast.success(ms.routesSaved);
		},
		onError: (e) => {
			if (e instanceof ApiError && e.code === 'STORAGE_REFUSED') {
				const reason = fieldErrors(e).connection;
				refusal = reason ? storageRefusal(reason, ms) : m.integrations.testNoAnswer;
			} else toast.error(errorMessage(e));
		}
	}));

	const rows = $derived(
		(
			[
				['images', ms.images, ms.imagesHere, ms.imagesHereHelp, ms.imagesCloudHelp],
				['backups', ms.backups, ms.backupsNone, ms.backupsNoneHelp, ms.backupsCloudHelp]
			] as const
		).map(([use, label, off, offHelp, onHelp]) => ({
			use,
			label,
			off,
			help: form?.[use] ? onHelp : offHelp,
			warn: use === 'backups' && !form?.backups,
			// Only accounts with a bucket for it.
			options: choices(loaded.list ?? [], 'storage', use).filter(
				(p) => p.values[use === 'images' ? 'image_bucket' : 'backup_bucket']
			)
		}))
	);

	const target = $derived(
		loaded.routes?.images ? STORAGE_NAMES[loaded.routes.images] : ms.imagesHere.toLowerCase()
	);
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
		if (dirty && !save.isPending && (type === 'leave' || !confirm(m.settings.leave))) cancel();
	});
</script>

<SettingsCard
	id="sec-storage-routes"
	icon={HardDriveIcon}
	title={ms.routesTitle}
	help={ms.routesHelp}
>
	{#if loaded.error}
		<p class="text-sm text-destructive">{errorMessage(loaded.error)}</p>
	{:else if !form || !loaded.list}
		<Skeleton class="h-24 w-full" />
	{:else}
		<form
			onsubmit={(e) => {
				e.preventDefault();
				if (form) save.mutate({ ...form });
			}}
		>
			<div class="grid gap-x-4 gap-y-5 sm:grid-cols-2">
				{#each rows as r (r.use)}
					<div class="space-y-1.5">
						<Label for="use-{r.use}">{r.label}</Label>
						<select
							id="use-{r.use}"
							bind:value={form[r.use]}
							class="{nativeSelect} w-full"
							aria-describedby="use-{r.use}-help"
						>
							<option value="">{r.off}</option>
							{#each r.options as p (p.id)}<option value={p.id}>{p.name}</option>{/each}
						</select>
						<p
							id="use-{r.use}-help"
							class="text-xs {r.warn ? 'text-warning-text' : 'text-muted-foreground'}"
						>
							{r.help}
						</p>
					</div>
				{/each}
			</div>
			{#if refusal}
				<p role="alert" class="mt-4 flex items-start gap-2 text-sm text-destructive">
					<CircleXIcon class="mt-0.5 size-4 shrink-0" aria-hidden="true" />{refusal}
				</p>
			{/if}
			<RoutesFooter
				{dirty}
				saving={save.isPending}
				ondiscard={() => {
					refusal = '';
					form = loaded.routes ? { ...loaded.routes } : null;
				}}
			/>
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
						disabled={dirty || busy}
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
