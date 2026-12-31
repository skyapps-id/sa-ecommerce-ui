<script lang="ts">
	import { createQuery, keepPreviousData } from '@tanstack/svelte-query';
	import KeyRoundIcon from '@lucide/svelte/icons/key-round';
	import PencilIcon from '@lucide/svelte/icons/pencil';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import SearchIcon from '@lucide/svelte/icons/search';
	import type { User } from '@sa-ecommerce/api';
	import * as Table from '@sa-ecommerce/ui/components/ui/table/index.js';
	import { Badge } from '@sa-ecommerce/ui/components/ui/badge/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import MultiSelect from '#lib/components/MultiSelect.svelte';
	import BranchFilter from '#lib/components/BranchFilter.svelte';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import Pager from '#lib/components/layout/Pager.svelte';
	import TableState from '#lib/components/layout/TableState.svelte';
	import SetPasswordDialog from '#lib/components/users/SetPasswordDialog.svelte';
	import UserDialog from '#lib/components/users/UserDialog.svelte';
	import { BranchFilter as Filter } from '#lib/branch-filter.svelte.js';
	import { api } from '@sa-ecommerce/ui/api.js';
	import { formatDateTime } from '@sa-ecommerce/ui/format.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import { useBranches } from '#lib/branches.svelte.js';
	import { session } from '#lib/session.svelte.js';
	import { covers, initials, roleName } from '#lib/users.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';

	const m = $derived(t());
	const mu = $derived(m.users);
	const LIMIT = 20;

	let searchInput = $state('');
	let search = $state('');
	let role = $state<string[]>([]);
	let status = $state<('active' | 'inactive')[]>([]);
	const branch = new Filter();
	let page = $state(1);
	$effect(() => {
		const v = searchInput.trim();
		const timer = setTimeout(() => {
			if (v !== search) {
				search = v;
				page = 1;
			}
		}, 300);
		return () => clearTimeout(timer);
	});

	const rolesQ = createQuery(() => ({
		queryKey: ['roles', 'list'],
		queryFn: () => api.admin.roles.list()
	}));
	const roles = $derived(rolesQ.data ?? []);

	const listQ = createQuery(() => ({
		queryKey: ['users', 'list', { search, role, status, branch: branch.id, page }],
		queryFn: () =>
			branch.api.admin.users.list({
				q: search,
				role,
				active: status.length === 1 ? status[0] === 'active' : undefined,
				page,
				limit: LIMIT
			}),
		placeholderData: keepPreviousData
	}));
	const rows = $derived(listQ.data?.list ?? []);

	const branches = useBranches();
	const cols = $derived(branches.known ? 6 : 5);
	/** Which branches a user reaches, in words. */
	const reach = (u: User) =>
		u.all_branches
			? m.branches.all
			: branches.list
					.filter((b) => u.branch_ids.includes(b.id))
					.map((b) => b.name)
					.join(', ') || '-';

	let open = $state(false);
	let editing = $state<User | null>(null);
	let settingPassword = $state<User | null>(null);

	function edit(u: User | null) {
		editing = u;
		open = true;
	}

	/** Someone with more access than you is not yours to change. */
	function mayChange(u: User): boolean {
		const r = roles.find((x) => x.id === u.role?.id);
		return !u.role || (!!r && covers(session.admin, r));
	}
</script>

<PageHeader title={mu.title} description={mu.description}>
	{#snippet actions()}
		<Button onclick={() => edit(null)}><PlusIcon aria-hidden="true" />{mu.add}</Button>
	{/snippet}
</PageHeader>

<div class="grid grid-cols-2 gap-3 sm:flex">
	<div class="relative max-sm:col-span-2 sm:w-72">
		<label for="user-search" class="sr-only">{mu.search}</label>
		<SearchIcon
			class="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
			aria-hidden="true"
		/>
		<Input
			id="user-search"
			type="search"
			bind:value={searchInput}
			placeholder={mu.search}
			class="pl-8"
		/>
	</div>
	<BranchFilter filter={branch} onchange={() => (page = 1)} class="w-full sm:w-44" />
	<MultiSelect
		bind:value={role}
		options={roles.map((r) => ({ value: r.id, label: roleName(r, m.roles) }))}
		label={mu.role}
		allLabel={mu.allRoles}
		onchange={() => (page = 1)}
		class="w-full min-w-0 sm:w-48"
	/>
	<MultiSelect
		bind:value={status}
		options={[
			{ value: 'active', label: m.common.active },
			{ value: 'inactive', label: m.common.inactive }
		]}
		label={m.common.status}
		allLabel={mu.allStatuses}
		onchange={() => (page = 1)}
		class="w-full min-w-0 max-sm:col-span-full sm:w-40"
	/>
</div>

<div class="overflow-hidden rounded-xl border bg-card shadow-xs">
	<Table.Root>
		<Table.Header>
			<Table.Row>
				<Table.Head>{mu.user}</Table.Head>
				<Table.Head class="hidden sm:table-cell">{mu.role}</Table.Head>
				{#if branches.known}
					<Table.Head class="hidden md:table-cell">{m.branches.branch}</Table.Head>
				{/if}
				<Table.Head class="hidden lg:table-cell">{mu.lastLogin}</Table.Head>
				<Table.Head class="hidden md:table-cell">{m.common.status}</Table.Head>
				<Table.Head class="w-0"><span class="sr-only">{m.common.actions}</span></Table.Head>
			</Table.Row>
		</Table.Header>
		<Table.Body>
			{#if rows.length === 0}
				<TableState
					{cols}
					pending={listQ.isPending}
					error={listQ.error}
					empty={search || role.length || status.length ? mu.noMatch : mu.none}
				/>
			{:else}
				{#each rows as u (u.id)}
					<Table.Row>
						<Table.Cell class="w-full max-w-0 min-w-44 sm:w-auto sm:max-w-80">
							<div class="flex items-center gap-3">
								<span
									class={cn(
										'grid size-9 shrink-0 place-items-center rounded-full text-xs font-semibold',
										u.is_active ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'
									)}
									aria-hidden="true"
								>
									{initials(u.name)}
								</span>
								<div class="min-w-0">
									<p class="flex items-center gap-1.5">
										<span
											class={cn('truncate font-medium', !u.is_active && 'text-muted-foreground')}
										>
											{u.name}
										</span>
										{#if u.id === session.admin?.id}
											<Badge variant="secondary">{mu.you}</Badge>
										{/if}
									</p>
									<p class="truncate text-xs text-muted-foreground">{u.email}</p>
									<p class="truncate text-xs text-muted-foreground sm:hidden">
										{roleName(u.role, m.roles) || mu.noRole}{u.is_active
											? ''
											: ` · ${m.common.inactive}`}
									</p>
								</div>
							</div>
						</Table.Cell>
						<Table.Cell class="hidden sm:table-cell">
							{#if u.role}{roleName(u.role, m.roles)}
							{:else}<span class="text-warning-text">{mu.noRole}</span>{/if}
						</Table.Cell>
						{#if branches.known}
							<Table.Cell class="hidden max-w-56 truncate md:table-cell">{reach(u)}</Table.Cell>
						{/if}
						<Table.Cell class="hidden text-muted-foreground lg:table-cell">
							{u.last_login_at ? formatDateTime(u.last_login_at, locale.current) : mu.never}
						</Table.Cell>
						<Table.Cell class="hidden md:table-cell">
							<Badge variant={u.is_active ? 'success' : 'muted'}>
								{u.is_active ? m.common.active : m.common.inactive}
							</Badge>
						</Table.Cell>
						<Table.Cell>
							{#if mayChange(u)}
								<div class="flex justify-end gap-1">
									{#if u.id !== session.admin?.id}
										<Button
											variant="ghost"
											size="icon-sm"
											aria-label={mu.setPassword(u.name)}
											title={mu.setPassword(u.name)}
											onclick={() => (settingPassword = u)}
										>
											<KeyRoundIcon aria-hidden="true" />
										</Button>
									{/if}
									<Button
										variant="ghost"
										size="icon-sm"
										aria-label={mu.edit(u.name)}
										title={mu.edit(u.name)}
										onclick={() => edit(u)}
									>
										<PencilIcon aria-hidden="true" />
									</Button>
								</div>
							{/if}
						</Table.Cell>
					</Table.Row>
				{/each}
			{/if}
		</Table.Body>
	</Table.Root>
</div>

<Pager bind:page hasMore={listQ.data?.pagination.has_more ?? false} />

<UserDialog bind:open {editing} {roles} />
<SetPasswordDialog bind:user={settingPassword} />
