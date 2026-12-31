<script lang="ts">
	import { createQuery, useQueryClient } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import CircleCheckIcon from '@lucide/svelte/icons/circle-check';
	import CircleXIcon from '@lucide/svelte/icons/circle-x';
	import CloudIcon from '@lucide/svelte/icons/cloud';
	import DatabaseBackupIcon from '@lucide/svelte/icons/database-backup';
	import DownloadIcon from '@lucide/svelte/icons/download';
	import EraserIcon from '@lucide/svelte/icons/eraser';
	import LoaderCircleIcon from '@lucide/svelte/icons/loader-circle';
	import Trash2Icon from '@lucide/svelte/icons/trash-2';
	import { codeMessage, type Backup, type PurgeScope } from '@sa-ecommerce/api';
	import { PUBLIC_API_BASE_URL } from '$app/env/public';
	import TableState from '#lib/components/layout/TableState.svelte';
	import PurgeDialog from '#lib/components/settings/PurgeDialog.svelte';
	import SettingsCard from '#lib/components/settings/SettingsCard.svelte';
	import * as AlertDialog from '@sa-ecommerce/ui/components/ui/alert-dialog/index.js';
	import * as Table from '@sa-ecommerce/ui/components/ui/table/index.js';
	import { Badge } from '@sa-ecommerce/ui/components/ui/badge/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { api, ApiError, errorMessage } from '@sa-ecommerce/ui/api.js';
	import { formatDateTime } from '@sa-ecommerce/ui/format.js';
	import { formatBytes, STORAGE_NAMES } from '#lib/data.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';

	const m = $derived(t());
	const md = $derived(m.data);
	const queryClient = useQueryClient();

	const KEY = ['data', 'backups'];
	const listQ = createQuery(() => ({
		queryKey: KEY,
		queryFn: () => api.admin.data.backups(),
		refetchInterval: (q) =>
			q.state.data?.job?.status === 'running' || q.state.data?.copies?.running ? 1500 : false
	}));
	const rows = $derived(listQ.data?.list ?? []);
	const keep = $derived(listQ.data?.keep_daily ?? 0);
	const job = $derived(listQ.data?.job ?? null);
	const running = $derived(job?.status === 'running');
	const copies = $derived(listQ.data?.copies ?? null);
	const cloud = $derived(copies ? STORAGE_NAMES[copies.provider] : '');
	const off = $derived(listQ.error instanceof ApiError && listQ.error.status === 404);
	const refresh = () => queryClient.invalidateQueries({ queryKey: KEY });

	// A purge changes what every other page shows; after a wipe even the
	// store's name, so the page starts over.
	let watched = '';
	$effect(() => {
		if (!job) return;
		if (job.status === 'running') watched = job.id;
		else if (watched === job.id) {
			watched = '';
			if (job.kind !== 'purge' || job.status !== 'done') return;
			if (job.scope === 'all') window.location.reload();
			else void queryClient.invalidateQueries();
		}
	});

	let starting = $state(false);
	async function backup() {
		starting = true;
		try {
			await api.admin.data.backup();
		} catch (e) {
			toast.error(errorMessage(e));
		} finally {
			await refresh();
			starting = false;
		}
	}

	const fileUrl = (name: string) =>
		`${PUBLIC_API_BASE_URL.replace(/\/+$/, '')}/v1/admin/data/backups/${encodeURIComponent(name)}/file`;

	let removing = $state<Backup | null>(null);
	async function remove() {
		if (!removing) return;
		try {
			await api.admin.data.removeBackup(removing.name);
			toast.success(md.removed);
		} catch (e) {
			toast.error(errorMessage(e));
		} finally {
			removing = null;
			void refresh();
		}
	}

	const SCOPES: PurgeScope[] = ['transactions', 'all'];
	let scope = $state<PurgeScope>('transactions');
	let asking = $state(false);
</script>

{#snippet actions(b: Backup)}
	<div class="flex justify-end gap-1">
		<Button
			href={fileUrl(b.name)}
			download={b.name}
			variant="ghost"
			size="icon-sm"
			aria-label={md.download(b.name)}
			title={md.download(b.name)}
		>
			<DownloadIcon aria-hidden="true" />
		</Button>
		<Button
			variant="ghost"
			size="icon-sm"
			disabled={running}
			onclick={() => (removing = b)}
			aria-label={md.remove(b.name)}
			title={md.remove(b.name)}
		>
			<Trash2Icon aria-hidden="true" />
		</Button>
	</div>
{/snippet}

{#if off}
	<p class="rounded-xl border bg-card p-6 text-sm text-muted-foreground">{md.off}</p>
{:else}
	{#if job && (job.kind !== 'images' || running)}
		<div
			role="status"
			class="flex items-start gap-3 rounded-xl border bg-card px-5 py-4 text-sm sm:px-6"
		>
			{#if job.status === 'running'}
				<LoaderCircleIcon
					class="mt-0.5 size-4 shrink-0 text-primary motion-safe:animate-spin"
					aria-hidden="true"
				/>
				<div>
					<p class="font-medium">{md.running[job.step]}</p>
					{#if job.kind === 'purge' && job.step !== 'copy'}<p class="text-muted-foreground">
							{md.runningPurge}
						</p>{/if}
				</div>
			{:else if job.status === 'done'}
				<CircleCheckIcon class="mt-0.5 size-4 shrink-0 text-success-text" aria-hidden="true" />
				<div class="min-w-0">
					<p class="font-medium">{job.kind === 'purge' ? md.purgeDone : md.backupDone}</p>
					{#if job.backup}
						<p class="wrap-anywhere text-muted-foreground">
							{job.kind === 'purge' ? md.purgeDoneHelp(job.backup) : job.backup}
						</p>
					{/if}
				</div>
			{:else}
				<CircleXIcon class="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden="true" />
				<div>
					<p class="font-medium">{job.kind === 'purge' ? md.purgeFailed : md.backupFailed}</p>
					<p class="text-muted-foreground">
						{codeMessage(job.error || 'INTERNAL_ERROR', locale.current)}
					</p>
				</div>
			{/if}
		</div>
	{/if}

	<SettingsCard
		id="sec-backup"
		icon={DatabaseBackupIcon}
		title={md.backupTitle}
		help={md.backupHelp}
	>
		<div class="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
			<div class="max-w-2xl space-y-1 text-sm">
				{#if listQ.data}<p>{keep > 0 ? md.daily(keep) : md.dailyOff}</p>{/if}
				{#if copies}
					<p
						class="flex items-start gap-1.5 {copies.failed
							? 'text-destructive'
							: 'text-muted-foreground'}"
					>
						{#if copies.running}
							<LoaderCircleIcon
								class="mt-0.5 size-4 shrink-0 motion-safe:animate-spin"
								aria-hidden="true"
							/>{md.copies.running(cloud)}
						{:else if copies.failed}
							<CircleXIcon class="mt-0.5 size-4 shrink-0" aria-hidden="true" />
							{md.copies.failed(cloud)}
						{:else}
							<CloudIcon class="mt-0.5 size-4 shrink-0" aria-hidden="true" />
							{md.copies.ok(cloud, copies.at ? formatDateTime(copies.at, locale.current) : '-')}
						{/if}
					</p>
					<p class="text-muted-foreground">{md.encrypted}</p>
				{:else if listQ.data}
					<p class="text-muted-foreground">{md.copyAway}</p>
					<p>
						<span class="text-warning-text">{md.copies.none}</span>
						<a class="font-medium text-primary hover:underline" href="/settings/storage">
							{md.copies.setUp}
						</a>
					</p>
				{/if}
			</div>
			<Button class="shrink-0" disabled={starting || running || !listQ.data} onclick={backup}>
				<DatabaseBackupIcon aria-hidden="true" />{md.make}
			</Button>
		</div>

		<div class="mt-5 max-h-96 overflow-auto rounded-lg border">
			<Table.Root>
				<Table.Header>
					<Table.Row>
						<Table.Head>{md.made}</Table.Head>
						<Table.Head class="hidden lg:table-cell">{md.file}</Table.Head>
						<Table.Head class="hidden sm:table-cell">{md.kind}</Table.Head>
						<Table.Head class="hidden text-right sm:table-cell">{md.size}</Table.Head>
						<Table.Head><span class="sr-only">{m.common.actions}</span></Table.Head>
					</Table.Row>
				</Table.Header>
				<Table.Body>
					{#if rows.length === 0}
						<TableState cols={5} pending={listQ.isPending} error={listQ.error} empty={md.none} />
					{:else}
						{#each rows as b (b.name)}
							<Table.Row>
								<Table.Cell>
									{formatDateTime(b.created_at, locale.current)}
									<p class="text-xs text-muted-foreground sm:hidden">
										{md.kinds[b.kind]} · {formatBytes(b.bytes, locale.current)}
									</p>
								</Table.Cell>
								<Table.Cell class="hidden font-mono text-xs text-muted-foreground lg:table-cell">
									<span class="inline-flex items-center gap-1.5">
										{b.name}
										{#if b.copied}
											<CloudIcon
												class="size-3.5 shrink-0 text-success-text"
												aria-label={md.copies.has(cloud)}
											/>
										{/if}
									</span>
								</Table.Cell>
								<Table.Cell class="hidden sm:table-cell">
									<Badge variant={b.kind === 'pre-wipe' ? 'warning' : 'muted'}>
										{md.kinds[b.kind]}
									</Badge>
								</Table.Cell>
								<Table.Cell class="hidden text-right tabular-nums sm:table-cell">
									{formatBytes(b.bytes, locale.current)}
								</Table.Cell>
								<Table.Cell>{@render actions(b)}</Table.Cell>
							</Table.Row>
						{/each}
					{/if}
				</Table.Body>
			</Table.Root>
		</div>

		<div class="mt-5 rounded-lg bg-muted/50 p-4 text-sm">
			<h3 class="font-medium">{md.restoreTitle}</h3>
			<p class="mt-1 text-muted-foreground">{md.restoreHelp}</p>
			<code class="mt-2 block font-mono text-xs wrap-anywhere">
				make restore FILE={rows[0]?.name ?? '….sabackup'}
			</code>
		</div>
	</SettingsCard>

	<SettingsCard id="sec-reset" icon={EraserIcon} title={md.resetTitle} help={md.resetHelp}>
		<div class="grid gap-4 md:grid-cols-2">
			{#each SCOPES as s (s)}
				<section
					class="flex flex-col rounded-lg border p-5 {s === 'all' ? 'border-destructive/40' : ''}"
					aria-labelledby="reset-{s}"
				>
					<h3 id="reset-{s}" class="font-semibold">{md.scopes[s].title}</h3>
					<p class="mt-1 text-sm text-muted-foreground">{md.scopes[s].help}</p>
					<dl class="mt-4 mb-5 space-y-3 text-sm">
						<div>
							<dt class="font-medium">{md.deleted}</dt>
							<dd class="text-muted-foreground">{md.scopes[s].deleted}</dd>
						</div>
						<div>
							<dt class="font-medium">{md.kept}</dt>
							<dd class="text-muted-foreground">{md.scopes[s].kept}</dd>
						</div>
					</dl>
					<Button
						variant="destructive"
						class="mt-auto w-full sm:w-fit"
						disabled={running || !listQ.data}
						onclick={() => {
							scope = s;
							asking = true;
						}}
					>
						{md.scopes[s].action}…
					</Button>
				</section>
			{/each}
		</div>
	</SettingsCard>
{/if}

{#if asking}
	<PurgeDialog bind:open={asking} {scope} onstarted={() => void refresh()} />
{/if}

<AlertDialog.Root bind:open={() => !!removing, (v) => !v && (removing = null)}>
	<AlertDialog.Content>
		<AlertDialog.Header>
			<AlertDialog.Title>{md.removeTitle}</AlertDialog.Title>
			<AlertDialog.Description class="wrap-anywhere">
				{md.removeBody(removing?.name ?? '')}
				{#if removing?.copied}{md.removeCopy}{/if}
			</AlertDialog.Description>
		</AlertDialog.Header>
		<AlertDialog.Footer>
			<AlertDialog.Cancel>{m.common.cancel}</AlertDialog.Cancel>
			<AlertDialog.Action variant="destructive" onclick={remove}>
				{m.common.delete}
			</AlertDialog.Action>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>
