<script lang="ts">
	import { createQuery, useQueryClient } from '@tanstack/svelte-query';
	import LockIcon from '@lucide/svelte/icons/lock';
	import Trash2Icon from '@lucide/svelte/icons/trash-2';
	import { toast } from 'svelte-sonner';
	import type { Permission, Role } from '@sa-ecommerce/api';
	import * as AlertDialog from '@sa-ecommerce/ui/components/ui/alert-dialog/index.js';
	import { Badge } from '@sa-ecommerce/ui/components/ui/badge/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { Label } from '@sa-ecommerce/ui/components/ui/label/index.js';
	import { Skeleton } from '@sa-ecommerce/ui/components/ui/skeleton/index.js';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import SaveBar from '#lib/components/settings/SaveBar.svelte';
	import { goto } from '$app/navigation';
	import { api, ApiError, errorMessage } from '@sa-ecommerce/ui/api.js';
	import { t } from '#lib/i18n/locale.svelte.js';
	import { may, session } from '#lib/session.svelte.js';
	import { covers, permissionGroups, roleName, togglePermission } from '#lib/users.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';

	interface Props {
		/** Empty for a new role. */
		id?: string;
		/** The role a new one starts from. */
		from?: string;
	}

	let { id = '', from = '' }: Props = $props();
	const queryClient = useQueryClient();
	const m = $derived(t());
	const mr = $derived(m.roles);
	const source = $derived(id || from);

	const catalogQ = createQuery(() => ({
		queryKey: ['roles', 'permissions'],
		queryFn: () => api.admin.roles.permissions(),
		staleTime: Infinity
	}));
	const roleQ = createQuery(() => ({
		queryKey: ['roles', 'detail', source],
		queryFn: () => api.admin.roles.get(source),
		enabled: !!source
	}));
	// Read together: a query only reports changes to what was read from it.
	const data = $derived([catalogQ.data, roleQ.data] as const);
	const queryErrors = $derived([catalogQ.error, roleQ.error]);
	const catalog = $derived(data[0] ?? []);
	const groups = $derived(permissionGroups(catalog));
	const loaded = $derived(data[1]);
	const role = $derived(id ? loaded : undefined);
	const loadError = $derived(queryErrors.find(Boolean));
	const ready = $derived(!!data[0] && (!source || !!loaded));

	const isOwner = $derived(role?.code === 'owner');
	const isDemo = $derived(role?.code === 'demo');
	const locked = $derived(isOwner || isDemo || (!!role && !covers(session.admin, role)));

	// What is saved, or what a new role starts with.
	const start = $derived({
		name: role ? roleName(role, mr) : loaded ? mr.copyName(roleName(loaded, mr)) : '',
		permissions: (loaded?.permissions ?? []).filter((p) => !!id || may(p))
	});
	let edited = $state<{ name: string; permissions: string[] } | null>(null);
	const form = $derived(edited ?? start);
	const dirty = $derived(
		!id ||
			(!!edited &&
				(edited.name !== start.name || edited.permissions.join() !== start.permissions.join()))
	);
	let errors = $state<{ name?: string; permissions?: string }>({});
	let busy = $state(false);

	function change(next: Partial<typeof start>) {
		edited = { ...form, ...next };
		errors = {};
	}
	const set = (code: string, on: boolean) =>
		change({ permissions: togglePermission(form.permissions, code, on, catalog) });
	function setAll(items: Permission[], on: boolean) {
		let next = form.permissions;
		for (const p of items) if (may(p.code)) next = togglePermission(next, p.code, on, catalog);
		change({ permissions: next });
	}

	function saved(r: Role) {
		queryClient.setQueryData(['roles', 'detail', r.id], r);
		void queryClient.invalidateQueries({ queryKey: ['roles', 'list'] });
	}

	async function save(e: SubmitEvent) {
		e.preventDefault();
		errors = {
			name: form.name.trim() ? undefined : mr.nameRequired,
			permissions: form.permissions.length ? undefined : mr.pickOne
		};
		if (errors.name || errors.permissions) {
			if (errors.permissions && !errors.name) toast.error(errors.permissions);
			document.getElementById('role-name')?.focus();
			return;
		}
		busy = true;
		// A built-in role keeps the name the server knows, not its translation.
		const input = {
			name: role?.code ? role.name : form.name.trim(),
			permissions: form.permissions
		};
		try {
			const r = id ? await api.admin.roles.update(id, input) : await api.admin.roles.create(input);
			saved(r);
			toast.success(mr.saved, { description: mr.savedHelp });
			// It may be your own.
			if (r.id === session.admin?.role?.id) session.admin = await api.admin.auth.me();
			edited = null;
			if (!id) await goto(`/roles/${r.id}`, { replace: true });
		} catch (err) {
			if (err instanceof ApiError && err.code === 'ROLE_NAME_TAKEN') {
				errors = { name: errorMessage(err) };
			}
			toast.error(errorMessage(err));
		} finally {
			busy = false;
		}
	}

	let deleting = $state(false);
	async function remove() {
		busy = true;
		try {
			await api.admin.roles.remove(id);
			toast.success(mr.deleted);
			void queryClient.invalidateQueries({ queryKey: ['roles', 'list'] });
			await goto('/roles');
		} catch (err) {
			toast.error(errorMessage(err));
		} finally {
			busy = false;
			deleting = false;
		}
	}
</script>

<PageHeader
	title={id ? (role ? roleName(role, mr) : mr.title) : mr.newTitle}
	description={role ? mr.usersN(role.users) : undefined}
	back={{ href: '/roles', label: mr.back }}
>
	{#snippet actions()}
		{#if role?.code}<Badge variant="secondary">{mr.builtIn}</Badge>{/if}
		{#if role && !role.code && !locked}
			<Button
				variant="outline"
				class="text-destructive hover:text-destructive"
				onclick={() => (deleting = true)}
			>
				<Trash2Icon aria-hidden="true" />{m.common.delete}
			</Button>
		{/if}
	{/snippet}
</PageHeader>

{#if loadError}
	<p class="text-destructive">{errorMessage(loadError)}</p>
{:else if !ready}
	<Skeleton class="h-96 w-full" />
{:else}
	<form class="space-y-4" onsubmit={save} novalidate>
		{#if locked}
			<p class="flex items-center gap-2 rounded-lg border bg-muted px-4 py-3 text-sm" role="status">
				<LockIcon class="size-4 shrink-0" aria-hidden="true" />
				{isOwner
					? mr.ownerNote
					: isDemo
						? mr.demoNote
						: errorMessage(new ApiError(403, 'PRIVILEGE_TOO_HIGH', ''))}
			</p>
		{:else}
			<section
				class="grid items-center gap-x-6 gap-y-3 rounded-xl border bg-card p-4 shadow-xs sm:grid-cols-2"
			>
				<div class="space-y-1.5">
					<Label for="role-name">{mr.name}</Label>
					<Input
						id="role-name"
						bind:value={() => form.name, (v) => change({ name: v })}
						maxlength={40}
						disabled={!!role?.code}
						aria-invalid={!!errors.name}
						aria-describedby="role-name-note"
					/>
					<p
						id="role-name-note"
						class={cn('text-xs', errors.name ? 'text-destructive' : 'text-muted-foreground')}
					>
						{errors.name ?? (role?.code ? mr.nameLocked : mr.nameHelp)}
					</p>
				</div>
				<div class="text-sm">
					<p class="font-semibold tabular-nums" aria-live="polite">
						{mr.permissionsN(form.permissions.length, catalog.length)}
					</p>
					<div class="mt-2 h-2 overflow-hidden rounded-full bg-muted" aria-hidden="true">
						<div
							class="h-full rounded-full bg-primary transition-[width] duration-200"
							style:width="{(form.permissions.length / catalog.length) * 100}%"
						></div>
					</div>
					<p class="mt-2 text-xs text-muted-foreground">{mr.needsHelp}</p>
				</div>
			</section>
		{/if}

		<div class="gap-4 space-y-4 md:columns-2 xl:columns-3">
			{#each groups as g (g.key)}
				{@render group(
					g.key,
					g.items,
					g.items.filter((p) => form.permissions.includes(p.code)).length,
					g.items.filter((p) => may(p.code))
				)}
			{/each}
		</div>

		{#if !locked}
			<SaveBar {dirty} saving={busy} ondiscard={() => ((edited = null), (errors = {}))} />
		{/if}
	</form>
{/if}

{#snippet group(key: string, items: Permission[], count: number, mine: Permission[])}
	<fieldset
		disabled={locked}
		class="break-inside-avoid overflow-hidden rounded-xl border bg-card shadow-xs"
	>
		<legend class="sr-only">{mr.groups[key] ?? key}</legend>
		<div class="flex items-center justify-between gap-3 border-b bg-muted/40 px-4 py-2.5">
			<span class="font-semibold" aria-hidden="true">{mr.groups[key] ?? key}</span>
			<label class="flex items-center gap-2 text-xs text-muted-foreground">
				<span class="tabular-nums">{count}/{items.length}</span>
				<input
					type="checkbox"
					class="size-4 accent-primary"
					aria-label="{mr.all}: {mr.groups[key] ?? key}"
					disabled={mine.length === 0}
					checked={count === items.length}
					indeterminate={count > 0 && count < items.length}
					onchange={(e) => setAll(mine, e.currentTarget.checked)}
				/>
			</label>
		</div>
		<ul class="p-1.5">
			{#each items as p (p.code)}
				<li>
					<label
						class={cn(
							'flex items-start gap-3 rounded-lg px-2.5 py-2',
							locked || !may(p.code) ? 'cursor-not-allowed' : 'cursor-pointer hover:bg-muted/60'
						)}
						title={!locked && !may(p.code) ? mr.tooHigh : undefined}
					>
						<input
							type="checkbox"
							class="mt-0.5 size-4 shrink-0 accent-primary"
							disabled={!may(p.code)}
							checked={form.permissions.includes(p.code)}
							onchange={(e) => set(p.code, e.currentTarget.checked)}
						/>
						<span class={cn('min-w-0', !locked && !may(p.code) && 'opacity-60')}>
							<span class="block text-sm leading-tight font-medium">
								{mr.permissions[p.code]?.[0] ?? p.code}
							</span>
							<span class="mt-0.5 block text-xs text-muted-foreground">
								{mr.permissions[p.code]?.[1] ?? ''}
							</span>
						</span>
					</label>
				</li>
			{/each}
		</ul>
	</fieldset>
{/snippet}

<AlertDialog.Root bind:open={deleting}>
	<AlertDialog.Content>
		<AlertDialog.Header>
			<AlertDialog.Title>{mr.deleteTitle(role?.name ?? '')}</AlertDialog.Title>
			<AlertDialog.Description>{mr.deleteBody}</AlertDialog.Description>
		</AlertDialog.Header>
		<AlertDialog.Footer>
			<AlertDialog.Cancel disabled={busy}>{m.common.cancel}</AlertDialog.Cancel>
			<AlertDialog.Action variant="destructive" disabled={busy} onclick={remove}>
				{mr.delete}
			</AlertDialog.Action>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>
