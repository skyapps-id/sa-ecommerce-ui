<script lang="ts">
	import { useQueryClient } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import Building2Icon from '@lucide/svelte/icons/building-2';
	import MapPinIcon from '@lucide/svelte/icons/map-pin';
	import PencilIcon from '@lucide/svelte/icons/pencil';
	import PhoneIcon from '@lucide/svelte/icons/phone';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import TruckIcon from '@lucide/svelte/icons/truck';
	import WarehouseIcon from '@lucide/svelte/icons/warehouse';
	import type { Branch } from '@sa-ecommerce/api';
	import * as AlertDialog from '@sa-ecommerce/ui/components/ui/alert-dialog/index.js';
	import { Badge } from '@sa-ecommerce/ui/components/ui/badge/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Skeleton } from '@sa-ecommerce/ui/components/ui/skeleton/index.js';
	import BranchDialog from '#lib/components/BranchDialog.svelte';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import { api, errorMessage } from '@sa-ecommerce/ui/api.js';
	import { useBranches } from '#lib/branches.svelte.js';
	import { canOpen, may } from '#lib/session.svelte.js';
	import { t } from '#lib/i18n/locale.svelte.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';

	const m = $derived(t());
	const mb = $derived(m.branches);
	const queryClient = useQueryClient();
	const branches = useBranches();
	const manage = $derived(may('branch.manage'));

	let open = $state(false);
	let editing = $state<Branch | null>(null);
	let closing = $state<Branch | null>(null);
	let confirmOpen = $state(false);
	let busy = $state(false);

	function edit(b: Branch | null) {
		editing = b;
		open = true;
	}

	/** What a branch needs before it may sell. */
	const ready = (b: Branch) => !!b.address && b.has_pin && !!b.online_warehouse;

	async function setActive(b: Branch, on: boolean) {
		busy = true;
		try {
			await api.admin.branches.setActive(b.id, on);
			toast.success((on ? mb.opened : mb.closed)(b.name));
			void queryClient.invalidateQueries({ queryKey: ['branches'] });
			// A new branch comes with its cash account.
			void queryClient.invalidateQueries({ queryKey: ['cash'] });
			confirmOpen = false;
		} catch (e) {
			toast.error(errorMessage(e));
		} finally {
			busy = false;
		}
	}
</script>

<PageHeader title={mb.title} description={mb.description}>
	{#snippet actions()}
		{#if manage}
			<Button onclick={() => edit(null)}><PlusIcon aria-hidden="true" />{mb.add}</Button>
		{/if}
	{/snippet}
</PageHeader>

{#if branches.q.isPending}
	<div class="grid gap-4 lg:grid-cols-2">
		{#each { length: 2 }, i (i)}<Skeleton class="h-56 rounded-xl" />{/each}
	</div>
{:else if branches.q.isError}
	<p class="rounded-xl border py-10 text-center text-destructive">
		{errorMessage(branches.q.error)}
	</p>
{:else}
	<ul class="grid gap-4 lg:grid-cols-2">
		{#each branches.list as b (b.id)}
			<li class="flex flex-col rounded-xl border bg-card shadow-xs">
				<div class="flex items-center gap-3 border-b p-4">
					<span
						class={cn(
							'grid size-10 shrink-0 place-items-center rounded-lg',
							b.is_active ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'
						)}
						aria-hidden="true"
					>
						<Building2Icon class="size-5" />
					</span>
					<div class="min-w-0 flex-1">
						<h2 class="truncate font-semibold">{b.name}</h2>
						<p class="truncate text-sm text-muted-foreground">
							<span class="font-mono">{b.code}</span>{b.city ? ` · ${b.city}` : ''}
						</p>
					</div>
					<div class="flex shrink-0 flex-wrap justify-end gap-1">
						{#if b.is_hq && b.name !== mb.hq}<Badge variant="outline">{mb.hq}</Badge>{/if}
						<Badge variant={b.is_active ? 'success' : 'muted'}>
							{b.is_active ? m.common.active : m.common.inactive}
						</Badge>
					</div>
				</div>

				<dl class="flex-1 space-y-3 p-4 text-sm">
					{@render fact(
						MapPinIcon,
						mb.address,
						b.address && b.has_pin ? b.address : '',
						b.address ? mb.noPin : mb.noAddress,
						`/branches/${b.id}`,
						mb.setAddress
					)}
					{@render fact(
						WarehouseIcon,
						mb.warehouse,
						b.online_warehouse,
						mb.noWarehouse,
						canOpen('/warehouses') ? `/warehouses?new=${b.id}` : '',
						mb.setWarehouse
					)}
					{@render fact(PhoneIcon, mb.phone, b.phone || '-', '', '', '')}
				</dl>

				<div class="flex flex-wrap items-center justify-end gap-2 border-t px-4 py-3">
					{#if !b.is_active && !ready(b)}
						<p class="mr-auto text-xs text-muted-foreground">{mb.notReady}</p>
					{/if}
					{#if manage && !b.is_hq}
						{#if b.is_active}
							<Button
								variant="ghost"
								size="sm"
								disabled={busy}
								onclick={() => {
									closing = b;
									confirmOpen = true;
								}}
							>
								{mb.deactivate}
							</Button>
						{:else if ready(b)}
							<Button size="sm" disabled={busy} onclick={() => setActive(b, true)}>
								{mb.activate}
							</Button>
						{/if}
					{/if}
					{#if b.address}
						<Button variant="outline" size="sm" href="/branches/{b.id}">
							<TruckIcon aria-hidden="true" />{mb.shipping}
						</Button>
					{/if}
					{#if manage}
						<Button
							variant="outline"
							size="sm"
							aria-label={mb.edit(b.name)}
							onclick={() => edit(b)}
						>
							<PencilIcon aria-hidden="true" />{m.delivery.detail.edit}
						</Button>
					{/if}
				</div>
			</li>
		{/each}
	</ul>
{/if}

{#snippet fact(
	Icon: typeof MapPinIcon,
	label: string,
	value: string,
	missing: string,
	href: string,
	action: string
)}
	<div class="flex items-start gap-3">
		<Icon class="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
		<div class="min-w-0 flex-1">
			<dt class="text-xs text-muted-foreground">{label}</dt>
			<dd class={cn('wrap-break-word', !value && 'text-warning-text')}>{value || missing}</dd>
		</div>
		{#if !value && href}
			<Button {href} variant="outline" size="sm">{action}</Button>
		{/if}
	</div>
{/snippet}

<BranchDialog bind:open {editing} />

<AlertDialog.Root bind:open={confirmOpen}>
	<AlertDialog.Content>
		<AlertDialog.Header>
			<AlertDialog.Title>{mb.closeTitle(closing?.name ?? '')}</AlertDialog.Title>
			<AlertDialog.Description>{mb.closeBody}</AlertDialog.Description>
		</AlertDialog.Header>
		<AlertDialog.Footer>
			<AlertDialog.Cancel>{m.common.cancel}</AlertDialog.Cancel>
			<AlertDialog.Action disabled={busy} onclick={() => closing && setActive(closing, false)}>
				{mb.deactivate}
			</AlertDialog.Action>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>
