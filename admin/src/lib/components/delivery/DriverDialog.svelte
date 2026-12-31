<script lang="ts">
	import { untrack } from 'svelte';
	import { createQuery, useQueryClient } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import type { Driver, VehicleKind } from '@sa-ecommerce/api';
	import * as Dialog from '@sa-ecommerce/ui/components/ui/dialog/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { Label } from '@sa-ecommerce/ui/components/ui/label/index.js';
	import { Switch } from '@sa-ecommerce/ui/components/ui/switch/index.js';
	import PasswordInput from '@sa-ecommerce/ui/components/account/PasswordInput.svelte';
	import { api, ApiError, errorMessage, fieldErrors } from '@sa-ecommerce/ui/api.js';
	import { t } from '#lib/i18n/locale.svelte.js';
	import BranchSelect from '#lib/components/BranchSelect.svelte';
	import { useBranches } from '#lib/branches.svelte.js';
	import { may } from '#lib/session.svelte.js';
	import { nativeSelect } from '#lib/stock.js';
	import { MIN_PASSWORD } from '@sa-ecommerce/ui/password.js';
	import { PUBLIC_DRIVER_URL } from '$app/env/public';
	import VehicleIcon from './VehicleIcon.svelte';

	interface Props {
		open: boolean;
		/** null adds a driver. */
		editing: Driver | null;
		/** Where a new driver starts, unless changed. */
		branch?: string;
	}
	let { open = $bindable(), editing, branch = '' }: Props = $props();
	const m = $derived(t());
	const md = $derived(m.delivery.drivers);
	const queryClient = useQueryClient();
	const canCreate = $derived(may('user.manage'));

	let mode = $state<'new' | 'existing'>('new');
	let name = $state('');
	let email = $state('');
	let password = $state('');
	let userId = $state('');
	let phone = $state('');
	let vehicle = $state<VehicleKind>('motorcycle');
	let plate = $state('');
	let active = $state(true);
	let branchId = $state('');
	const branches = useBranches();
	let errors = $state<Record<string, string | undefined>>({});
	let busy = $state(false);

	$effect(() => {
		if (!open) return;
		mode = canCreate ? 'new' : 'existing';
		name = email = password = userId = '';
		phone = editing?.phone ?? '';
		vehicle = editing?.vehicle ?? 'motorcycle';
		plate = editing?.plate_no ?? '';
		active = editing?.is_active ?? true;
		branchId = editing?.branch_id || untrack(() => branch || branches.current);
		errors = {};
	});

	const candidatesQ = createQuery(() => ({
		queryKey: ['drivers', 'candidates'],
		queryFn: () => api.admin.delivery.drivers.candidates(),
		enabled: open && !editing
	}));
	const fresh = $derived(!editing && mode === 'new');

	async function save(e: SubmitEvent) {
		e.preventDefault();
		errors = {
			name: fresh && !name.trim() ? md.required : undefined,
			email: fresh && !/^\S+@\S+\.\S+$/.test(email.trim()) ? md.emailInvalid : undefined,
			password: fresh && password.length < MIN_PASSWORD ? m.access.passwordShort : undefined,
			user_id: !editing && !fresh && !userId ? md.required : undefined,
			phone:
				/^\+?[\d\s().-]+$/.test(phone.trim()) && phone.replace(/\D/g, '').length >= 8
					? undefined
					: md.phoneInvalid
		};
		if (Object.values(errors).some(Boolean)) return;
		busy = true;
		const input = { phone: phone.trim(), vehicle, plate_no: plate.trim(), branch_id: branchId };
		try {
			if (editing) {
				await api.admin.delivery.drivers.update(editing.id, { ...input, is_active: active });
			} else {
				let id = userId;
				if (fresh) {
					const role = (await api.admin.roles.list()).find((r) => r.code === 'courier');
					if (!role) {
						toast.error(md.noRole);
						return;
					}
					const user = await api.admin.users.create({
						name: name.trim(),
						email: email.trim(),
						password,
						role_id: role.id,
						is_active: true,
						// With one branch there is nothing to tell apart.
						all_branches: branches.list.length < 2,
						branch_ids: branches.list.length > 1 ? [branchId] : []
					});
					void queryClient.invalidateQueries({ queryKey: ['users'] });
					// The account exists now: a second try only adds the driver to it.
					id = userId = user.id;
					await candidatesQ.refetch();
					mode = 'existing';
				}
				await api.admin.delivery.drivers.create({ ...input, user_id: id });
			}
			toast.success(md.saved);
			void queryClient.invalidateQueries({ queryKey: ['drivers'] });
			void queryClient.invalidateQueries({ queryKey: ['trips'] });
			open = false;
		} catch (err) {
			if (err instanceof ApiError && err.code === 'EMAIL_TAKEN') {
				errors = { email: md.emailTaken };
				return;
			}
			const f = fieldErrors(err);
			errors = Object.fromEntries(
				Object.keys(f).map((k) => [k, k === 'phone' ? md.phoneInvalid : m.fields.fallback])
			);
			toast.error(errorMessage(err));
		} finally {
			busy = false;
		}
	}
</script>

{#snippet problem(key: string)}
	{#if errors[key]}<p id="driver-{key}-error" class="text-xs text-destructive">
			{errors[key]}
		</p>{/if}
{/snippet}

<Dialog.Root bind:open>
	<Dialog.Content class="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
		<Dialog.Header>
			<Dialog.Title>{editing ? md.editTitle : md.add}</Dialog.Title>
			<Dialog.Description>
				{editing ? editing.name : md.loginHelp(PUBLIC_DRIVER_URL)}
			</Dialog.Description>
		</Dialog.Header>
		<form class="space-y-4" onsubmit={save} novalidate autocomplete="off">
			{#if !editing && canCreate}
				<div class="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1" role="radiogroup">
					{#each ['new', 'existing'] as const as v (v)}
						<label
							class="flex h-8 cursor-pointer items-center justify-center rounded-md text-sm font-medium text-muted-foreground has-checked:bg-card has-checked:text-foreground has-checked:shadow-xs has-focus-visible:ring-2 has-focus-visible:ring-ring"
						>
							<input type="radio" value={v} bind:group={mode} class="sr-only" />
							{v === 'new' ? md.newUser : md.existing}
						</label>
					{/each}
				</div>
			{/if}
			<div class="grid gap-4 sm:grid-cols-2">
				{#if fresh}
					<div class="space-y-1.5">
						<Label for="driver-name">{md.name}</Label>
						<Input
							id="driver-name"
							bind:value={name}
							maxlength={100}
							aria-invalid={!!errors.name}
						/>
						{@render problem('name')}
					</div>
					<div class="space-y-1.5">
						<Label for="driver-email">{md.email}</Label>
						<Input
							id="driver-email"
							type="email"
							bind:value={email}
							maxlength={254}
							aria-invalid={!!errors.email}
						/>
						{@render problem('email')}
					</div>
					<div class="sm:col-span-2">
						<PasswordInput
							id="driver-password"
							label={md.password}
							bind:value={password}
							error={errors.password}
							generate
						/>
					</div>
				{:else if !editing}
					<div class="space-y-1.5 sm:col-span-2">
						<Label for="driver-user">{md.user}</Label>
						<select
							id="driver-user"
							bind:value={userId}
							class="{nativeSelect} w-full"
							aria-invalid={!!errors.user_id}
						>
							<option value="" disabled>{md.pickUser}</option>
							{#each candidatesQ.data ?? [] as c (c.id)}
								<option value={c.id}>{c.name} · {c.email}</option>
							{/each}
						</select>
						{#if candidatesQ.data?.length === 0}
							<p class="text-xs text-muted-foreground">{md.noUsers}</p>
						{/if}
						{@render problem('user_id')}
					</div>
				{/if}
				<BranchSelect id="driver-branch" bind:value={branchId} class="sm:col-span-2" />
				<div class="space-y-1.5">
					<Label for="driver-phone">{md.phone}</Label>
					<Input
						id="driver-phone"
						type="tel"
						inputmode="tel"
						bind:value={phone}
						maxlength={20}
						aria-invalid={!!errors.phone}
						aria-describedby="driver-phone-help"
					/>
					<p id="driver-phone-help" class="text-xs text-muted-foreground">{md.phoneHelp}</p>
					{@render problem('phone')}
				</div>
				<div class="space-y-1.5">
					<Label for="driver-plate">{md.plate}</Label>
					<Input
						id="driver-plate"
						bind:value={plate}
						maxlength={15}
						placeholder="B 1234 XYZ"
						class="uppercase placeholder:normal-case"
					/>
				</div>
				<fieldset class="sm:col-span-2">
					<legend class="text-sm font-medium">{md.vehicle}</legend>
					<div class="mt-1.5 grid grid-cols-3 gap-2">
						{#each ['motorcycle', 'car', 'van'] as const as v (v)}
							<label
								class="flex cursor-pointer flex-col items-center gap-1 rounded-lg border p-3 text-center text-sm font-medium hover:bg-accent has-checked:border-blue-600 has-checked:bg-blue-600/10 has-focus-visible:ring-3 has-focus-visible:ring-ring/50 dark:has-checked:border-blue-400"
							>
								<input
									type="radio"
									name="driver-vehicle"
									value={v}
									bind:group={vehicle}
									class="sr-only"
								/>
								<VehicleIcon vehicle={v} class="size-16" />
								{md.vehicles[v]}
							</label>
						{/each}
					</div>
					<p class="mt-1.5 text-xs text-muted-foreground">{md.vehicleHelp}</p>
				</fieldset>
			</div>
			{#if editing}
				<label class="flex items-center justify-between gap-4 rounded-lg border p-3">
					<span>
						<span class="block text-sm font-medium">{md.active}</span>
						<span class="block text-xs text-muted-foreground">{md.activeHelp}</span>
					</span>
					<Switch bind:checked={active} />
				</label>
			{/if}
			<Dialog.Footer>
				<Button variant="outline" onclick={() => (open = false)}>{m.common.cancel}</Button>
				<Button type="submit" disabled={busy}>{busy ? m.common.saving : m.common.save}</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>
