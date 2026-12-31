<script lang="ts">
	import { useQueryClient } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import type { Role, User } from '@sa-ecommerce/api';
	import * as Dialog from '@sa-ecommerce/ui/components/ui/dialog/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { Label } from '@sa-ecommerce/ui/components/ui/label/index.js';
	import { Switch } from '@sa-ecommerce/ui/components/ui/switch/index.js';
	import { api, ApiError, errorMessage, fieldErrors } from '@sa-ecommerce/ui/api.js';
	import { t } from '#lib/i18n/locale.svelte.js';
	import { useBranches } from '#lib/branches.svelte.js';
	import { session } from '#lib/session.svelte.js';
	import { nativeSelect } from '#lib/stock.js';
	import { MIN_PASSWORD } from '@sa-ecommerce/ui/password.js';
	import { covers, roleName } from '#lib/users.js';
	import PasswordInput from '@sa-ecommerce/ui/components/account/PasswordInput.svelte';

	interface Props {
		open: boolean;
		/** Null adds a new user. */
		editing: User | null;
		roles: Role[];
	}

	let { open = $bindable(), editing, roles }: Props = $props();
	const queryClient = useQueryClient();
	const m = $derived(t());
	const mu = $derived(m.users);

	const own = $derived(!!editing && editing.id === session.admin?.id);
	// Only what they could hand out, and the one the user has now.
	const choices = $derived(
		roles.filter((r) => covers(session.admin, r) || r.id === editing?.role?.id)
	);
	const about = $derived(m.roles.about[roles.find((r) => r.id === roleId)?.code ?? '']);

	let name = $state('');
	let email = $state('');
	let roleId = $state('');
	let active = $state(true);
	let password = $state('');
	let allBranches = $state(true);
	let branchIds = $state<string[]>([]);
	const branches = useBranches();
	/** The Owner always reaches every branch. */
	const owner = $derived(roles.find((r) => r.id === roleId)?.code === 'owner');
	let errors = $state<Record<string, string | undefined>>({});
	let busy = $state(false);

	$effect(() => {
		if (!open) return;
		name = editing?.name ?? '';
		email = editing?.email ?? '';
		roleId = editing?.role?.id ?? '';
		active = editing?.is_active ?? true;
		password = '';
		allBranches = editing?.all_branches ?? true;
		branchIds = [...(editing?.branch_ids ?? [])];
		errors = {};
	});

	// What was wrong may be right by now.
	$effect(() => {
		void [name, email, roleId, password, allBranches, branchIds];
		errors = {};
	});

	async function save(e: SubmitEvent) {
		e.preventDefault();
		errors = {
			name: name.trim() ? undefined : mu.required,
			email: /^\S+@\S+\.\S+$/.test(email.trim()) ? undefined : mu.emailInvalid,
			role_id: roleId ? undefined : mu.required,
			branch_ids: branchIds.length || allBranches || owner ? undefined : m.branches.userNone,
			password: editing || password.length >= MIN_PASSWORD ? undefined : m.access.passwordShort
		};
		if (Object.values(errors).some(Boolean)) return;
		busy = true;
		const input = {
			name: name.trim(),
			email: email.trim(),
			role_id: roleId,
			is_active: active,
			all_branches: allBranches || owner,
			branch_ids: allBranches || owner ? [] : branchIds
		};
		try {
			if (editing) await api.admin.users.update(editing.id, input);
			else await api.admin.users.create({ ...input, password });
			toast.success(editing ? mu.saved : mu.created);
			if (own) session.admin = await api.admin.auth.me();
			void queryClient.invalidateQueries({ queryKey: ['users'] });
			void queryClient.invalidateQueries({ queryKey: ['roles'] });
			open = false;
		} catch (err) {
			if (err instanceof ApiError && err.code === 'EMAIL_TAKEN') {
				errors = { email: mu.emailTaken };
				return;
			}
			errors = Object.fromEntries(Object.keys(fieldErrors(err)).map((k) => [k, m.fields.fallback]));
			toast.error(errorMessage(err));
		} finally {
			busy = false;
		}
	}
</script>

{#snippet reach(all: boolean, title: string, help: string)}
	<label
		class="flex cursor-pointer items-start gap-3 rounded-lg border p-3 hover:bg-muted/50 has-checked:border-primary has-checked:bg-primary/5"
	>
		<input
			type="radio"
			name="user-reach"
			value={all}
			bind:group={allBranches}
			class="mt-0.5 size-4 shrink-0 accent-primary"
		/>
		<span class="min-w-0">
			<span class="block text-sm font-medium">{title}</span>
			<span class="block text-xs text-muted-foreground">{help}</span>
		</span>
	</label>
{/snippet}

{#snippet problem(key: string)}
	{#if errors[key]}<p id="user-{key}-error" class="text-xs text-destructive">{errors[key]}</p>{/if}
{/snippet}

<Dialog.Root bind:open>
	<Dialog.Content class="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
		<Dialog.Header>
			<Dialog.Title>{editing ? mu.editTitle : mu.newTitle}</Dialog.Title>
			{#if own}<Dialog.Description>{mu.ownHelp}</Dialog.Description>{/if}
		</Dialog.Header>
		<form class="space-y-4" onsubmit={save} novalidate autocomplete="off">
			<div class="grid gap-4 sm:grid-cols-2">
				<div class="space-y-1.5">
					<Label for="user-name">{mu.name}</Label>
					<Input
						id="user-name"
						bind:value={name}
						maxlength={100}
						aria-invalid={!!errors.name}
						aria-describedby={errors.name ? 'user-name-error' : undefined}
					/>
					{@render problem('name')}
				</div>
				<div class="space-y-1.5">
					<Label for="user-email">{mu.email}</Label>
					<Input
						id="user-email"
						type="email"
						bind:value={email}
						maxlength={254}
						aria-invalid={!!errors.email}
						aria-describedby={errors.email ? 'user-email-error' : undefined}
					/>
					{@render problem('email')}
				</div>
			</div>
			<div class="space-y-1.5">
				<Label for="user-role">{mu.role}</Label>
				<select
					id="user-role"
					class="{nativeSelect} w-full"
					bind:value={roleId}
					disabled={own}
					aria-invalid={!!errors.role_id}
					aria-describedby="user-role-about"
				>
					<option value="" disabled>{mu.pickRole}</option>
					{#each choices as r (r.id)}<option value={r.id}>{roleName(r, m.roles)}</option>{/each}
				</select>
				{#if errors.role_id}
					{@render problem('role_id')}
				{:else if about}
					<p id="user-role-about" class="text-xs text-muted-foreground">{about}</p>
				{/if}
			</div>
			{#if !editing}
				<PasswordInput
					id="user-password"
					label={mu.password}
					bind:value={password}
					hint={mu.passwordHelp}
					error={errors.password}
					generate
				/>
			{/if}
			{#if branches.known && !owner}
				<fieldset
					class="min-w-0 space-y-2"
					disabled={own}
					aria-describedby={errors.branch_ids ? 'user-branch_ids-error' : undefined}
				>
					<legend class="mb-1.5 text-sm font-medium">{m.branches.userTitle}</legend>
					<div class="grid gap-2 sm:grid-cols-2">
						{@render reach(true, m.branches.userAll, m.branches.userAllHelp)}
						{@render reach(false, m.branches.userSome, m.branches.userSomeHelp)}
					</div>
					{#if !allBranches}
						<div class="grid gap-2 sm:grid-cols-2">
							{#each branches.list as b (b.id)}
								<label
									class="flex min-h-10 cursor-pointer items-center gap-3 rounded-md border px-3 py-2 text-sm hover:bg-muted/50 has-checked:border-primary has-checked:bg-primary/5"
								>
									<input
										type="checkbox"
										value={b.id}
										bind:group={branchIds}
										class="size-4 shrink-0 accent-primary"
									/>
									<span class="min-w-0 truncate">{b.name}</span>
								</label>
							{/each}
						</div>
					{/if}
					{@render problem('branch_ids')}
				</fieldset>
			{/if}
			<label class="flex items-center justify-between gap-4 rounded-lg border p-3">
				<span>
					<span class="block text-sm font-medium">{mu.active}</span>
					<span class="block text-xs text-muted-foreground">{mu.activeHelp}</span>
				</span>
				<Switch bind:checked={active} disabled={own} />
			</label>
			<Dialog.Footer>
				<Button variant="outline" onclick={() => (open = false)}>{m.common.cancel}</Button>
				<Button type="submit" disabled={busy}>{busy ? m.common.saving : m.common.save}</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>
