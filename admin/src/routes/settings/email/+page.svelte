<script lang="ts">
	import { createQuery, keepPreviousData, useQueryClient } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import ChevronLeftIcon from '@lucide/svelte/icons/chevron-left';
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import MailIcon from '@lucide/svelte/icons/mail';
	import SearchIcon from '@lucide/svelte/icons/search';
	import SendIcon from '@lucide/svelte/icons/send';
	import type { EmailLog, EmailStatus } from '@sa-ecommerce/api';
	import MultiSelect from '#lib/components/MultiSelect.svelte';
	import TableState from '#lib/components/layout/TableState.svelte';
	import SettingField from '#lib/components/settings/SettingField.svelte';
	import SettingsCard from '#lib/components/settings/SettingsCard.svelte';
	import * as Table from '@sa-ecommerce/ui/components/ui/table/index.js';
	import { Badge, type BadgeVariant } from '@sa-ecommerce/ui/components/ui/badge/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { Skeleton } from '@sa-ecommerce/ui/components/ui/skeleton/index.js';
	import { api, ApiError, errorMessage, fieldErrors } from '@sa-ecommerce/ui/api.js';
	import { formatDateTime } from '@sa-ecommerce/ui/format.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import { session } from '#lib/session.svelte.js';

	const m = $derived(t());
	const mm = $derived(m.mail);
	const queryClient = useQueryClient();

	const LIMIT = 20;
	const STATUSES: EmailStatus[] = ['failed', 'pending', 'sent', 'skipped'];
	const variants: Record<EmailStatus, BadgeVariant> = {
		failed: 'destructive',
		pending: 'warning',
		sent: 'success',
		skipped: 'muted'
	};

	const statusQ = createQuery(() => ({
		queryKey: ['settings', 'email'],
		queryFn: () => api.admin.mail.status()
	}));
	const mail = $derived(statusQ.data);
	const live = $derived(mail?.provider !== 'sandbox');

	// Test
	let to = $state(session.admin?.email ?? '');
	let toError = $state('');
	let sending = $state(false);
	async function send(e: SubmitEvent) {
		e.preventDefault();
		sending = true;
		toError = '';
		try {
			await api.admin.mail.test(to.trim(), locale.current);
			toast.success(mm.testSent(to.trim()));
		} catch (e) {
			const reason = e instanceof ApiError ? e.details?.reason : undefined;
			toError = fieldErrors(e).to
				? m.storeSettings.errors.email
				: reason
					? `${errorMessage(e)} ${reason}`
					: errorMessage(e);
		} finally {
			sending = false;
		}
	}

	// Log
	let status = $state<EmailStatus[]>([]);
	let searchInput = $state('');
	let search = $state('');
	let page = $state(1);
	$effect(() => {
		const value = searchInput.trim();
		const timer = setTimeout(() => {
			if (value !== search) {
				search = value;
				page = 1;
			}
		}, 300);
		return () => clearTimeout(timer);
	});
	const listQ = createQuery(() => ({
		queryKey: ['emails', { status, search, page }],
		queryFn: () => api.admin.mail.list({ status, q: search, page, limit: LIMIT }),
		placeholderData: keepPreviousData
	}));
	const rows = $derived(listQ.data?.list ?? []);
	const hasMore = $derived(listQ.data?.pagination.has_more ?? false);

	let retrying = $state('');
	async function retry(id: string) {
		retrying = id;
		try {
			await api.admin.mail.retry(id);
			toast.success(mm.retried);
		} catch (e) {
			toast.error(errorMessage(e));
		} finally {
			retrying = '';
			void queryClient.invalidateQueries({ queryKey: ['emails'] });
		}
	}
</script>

{#snippet line(label: string, value: string)}
	<div class="flex flex-wrap justify-between gap-x-4 gap-y-0.5 py-2.5 first:pt-0 last:pb-0">
		<dt class="text-muted-foreground">{label}</dt>
		<dd class="font-medium wrap-anywhere">{value}</dd>
	</div>
{/snippet}

<SettingsCard id="sec-sender" icon={MailIcon} title={mm.senderTitle} help={mm.senderHelp}>
	{#if statusQ.isError}
		<p class="text-sm text-destructive">{errorMessage(statusQ.error)}</p>
		<Button variant="outline" size="sm" class="mt-3" onclick={() => statusQ.refetch()}>
			{m.common.retry}
		</Button>
	{:else if !mail}
		<Skeleton class="h-36 w-full" />
	{:else}
		<div
			class="flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-lg bg-muted/50 px-3 py-2.5 text-sm"
		>
			<Badge variant={live ? 'success' : 'warning'}>
				{live ? mm.active(mail.provider === 'smtp' ? 'SMTP' : 'Mailjet') : mm.sandbox}
			</Badge>
			<p class="text-muted-foreground">{live ? mm.activeHelp : mm.sandboxHelp}</p>
			{#if mail.mailbox_url}
				<a
					href={mail.mailbox_url}
					target="_blank"
					rel="noopener"
					class="font-medium text-primary underline-offset-4 hover:underline"
				>
					{mm.openMailbox}
				</a>
			{/if}
		</div>
		<div class="mt-5 grid gap-x-10 gap-y-6 lg:grid-cols-2">
			<dl class="divide-y text-sm">
				{@render line(mm.fromName, mail.from_name)}
				{#if mail.from_email}
					{@render line(mm.fromEmail, mail.from_email)}
				{/if}
				{@render line(mm.replyTo, mail.reply_to || mm.noReplyTo)}
			</dl>
			<form class="flex items-start gap-2" onsubmit={send} novalidate>
				<div class="min-w-0 flex-1">
					<SettingField
						id="mail-test-to"
						label={mm.testTo}
						type="email"
						bind:value={to}
						maxlength={254}
						error={toError || undefined}
					/>
				</div>
				<Button type="submit" class="mt-5" disabled={sending || !to.trim()}>
					<SendIcon aria-hidden="true" />{sending ? mm.testSending : mm.testSend}
				</Button>
			</form>
		</div>
	{/if}
</SettingsCard>

<section class="space-y-3" aria-labelledby="mail-log">
	<h2 id="mail-log" class="text-base font-semibold">{mm.logTitle}</h2>
	<div class="flex flex-col gap-3 sm:flex-row">
		<div class="relative flex-1">
			<label for="mail-search" class="sr-only">{mm.search}</label>
			<SearchIcon
				class="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
				aria-hidden="true"
			/>
			<Input
				id="mail-search"
				type="search"
				bind:value={searchInput}
				placeholder={mm.searchPlaceholder}
				class="pl-8"
			/>
		</div>
		<MultiSelect
			bind:value={status}
			options={STATUSES.map((value) => ({ value, label: mm.status[value] }))}
			label={mm.statusFilter}
			allLabel={m.stockDocs.allStatuses}
			onchange={() => (page = 1)}
			class="w-full sm:w-56"
		/>
	</div>

	{#snippet about(r: EmailLog)}
		<p class="font-medium">{mm.kinds[r.kind]}</p>
		{#if r.order_no}
			<a
				href="/orders/{r.order_no}"
				class="font-mono text-xs whitespace-nowrap text-muted-foreground hover:underline"
			>
				{r.order_no}
			</a>
		{/if}
	{/snippet}

	{#snippet state(r: EmailLog)}
		<Badge variant={variants[r.status]}>{mm.status[r.status]}</Badge>
		{#if r.status === 'skipped'}
			<p class="mt-1 text-xs text-muted-foreground">{mm.skippedNote}</p>
		{:else if r.error}
			<p class="mt-1 text-xs wrap-anywhere text-muted-foreground">
				{mm.attempts(r.attempts)}: {r.error}
			</p>
		{/if}
	{/snippet}

	<div class="overflow-hidden rounded-xl border bg-card shadow-xs">
		<Table.Root>
			<Table.Header>
				<Table.Row>
					<Table.Head class="hidden md:table-cell">{mm.time}</Table.Head>
					<Table.Head>{mm.recipient}</Table.Head>
					<Table.Head class="hidden sm:table-cell">{mm.about}</Table.Head>
					<Table.Head>{m.common.status}</Table.Head>
				</Table.Row>
			</Table.Header>
			<Table.Body>
				{#if rows.length === 0}
					<TableState
						cols={4}
						pending={listQ.isPending}
						error={listQ.error}
						empty={status.length || search ? mm.noMatch : mm.none}
					/>
				{:else}
					{#each rows as r (r.id)}
						<Table.Row>
							<Table.Cell class="hidden text-muted-foreground md:table-cell">
								{formatDateTime(r.created_at, locale.current)}
							</Table.Cell>
							<Table.Cell class="align-top wrap-anywhere whitespace-normal md:align-middle">
								{r.to}
								<div class="mt-1 sm:hidden">{@render about(r)}</div>
								<p class="text-xs text-muted-foreground md:hidden">
									{formatDateTime(r.created_at, locale.current)}
								</p>
							</Table.Cell>
							<Table.Cell class="hidden sm:table-cell">{@render about(r)}</Table.Cell>
							<Table.Cell class="align-top whitespace-normal md:align-middle">
								<div class="flex flex-wrap items-center justify-between gap-2">
									<div class="min-w-0">{@render state(r)}</div>
									{#if r.status === 'failed'}
										<Button
											variant="outline"
											size="sm"
											disabled={retrying === r.id}
											onclick={() => retry(r.id)}
										>
											{mm.retry}
										</Button>
									{/if}
								</div>
							</Table.Cell>
						</Table.Row>
					{/each}
				{/if}
			</Table.Body>
		</Table.Root>
	</div>

	<nav aria-label={m.common.pagination} class="flex items-center justify-end gap-2 text-sm">
		<span class="text-muted-foreground">{m.common.page(page)}</span>
		<Button
			variant="outline"
			size="icon-sm"
			disabled={page === 1}
			onclick={() => (page -= 1)}
			aria-label={m.common.previousPage}
		>
			<ChevronLeftIcon aria-hidden="true" />
		</Button>
		<Button
			variant="outline"
			size="icon-sm"
			disabled={!hasMore}
			onclick={() => (page += 1)}
			aria-label={m.common.nextPage}
		>
			<ChevronRightIcon aria-hidden="true" />
		</Button>
	</nav>
</section>
