<script lang="ts">
	import { tick } from 'svelte';
	import { goto } from '$app/navigation';
	import { createQuery, useQueryClient } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import XIcon from '@lucide/svelte/icons/x';
	import { Badge } from '@sa-ecommerce/ui/components/ui/badge/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { Label } from '@sa-ecommerce/ui/components/ui/label/index.js';
	import LedgerAccountSelect from '#lib/components/ledger/LedgerAccountSelect.svelte';
	import LedgerNotice from '#lib/components/ledger/LedgerNotice.svelte';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import DocSummary from '#lib/components/stock/DocSummary.svelte';
	import { useBranches } from '#lib/branches.svelte.js';
	import { api, errorMessage } from '@sa-ecommerce/ui/api.js';
	import {
		formatLedger,
		journalLines,
		journalTotals,
		lineProblem,
		newJournalLine,
		postable
	} from '#lib/ledger.js';
	import { nativeSelect, todayJakarta } from '#lib/stock.js';
	import { t } from '#lib/i18n/locale.svelte.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';

	const MAX_LINES = 100;
	const branches = useBranches();
	const GRID = $derived(
		cn(
			'md:grid md:items-start md:gap-2',
			branches.known
				? 'md:grid-cols-[minmax(0,1.3fr)_minmax(0,0.8fr)_minmax(0,1fr)_8.5rem_8.5rem_2rem]'
				: 'md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_9.5rem_9.5rem_2rem]'
		)
	);
	const label = 'text-xs font-medium text-muted-foreground md:sr-only';

	const queryClient = useQueryClient();
	const m = $derived(t());
	const ma = $derived(m.accounting);
	const mj = $derived(ma.journals);

	// A resend after a lost answer posts once.
	const clientId = crypto.randomUUID();
	let date = $state(todayJakarta());
	let description = $state('');
	let lines = $state([newJournalLine(), newJournalLine()]);
	let checked = $state(false);
	let busy = $state(false);

	const stateQ = createQuery(() => ({
		queryKey: ['ledger', 'state'],
		queryFn: () => api.admin.ledger.state()
	}));
	const accountsQ = createQuery(() => ({
		queryKey: ['ledger', 'accounts'],
		queryFn: () => api.admin.ledger.accounts.list()
	}));
	const accounts = $derived((accountsQ.data ?? []).filter(postable));
	const totals = $derived(journalTotals(lines));
	const balanced = $derived(totals.difference === '0' && totals.debit !== '0');
	const ready = $derived(
		!!stateQ.data?.started_at && balanced && !!description.trim() && journalLines(lines).length >= 2
	);

	// Every line is a branch's; a new one follows the line above it.
	$effect(() => {
		for (const [i, l] of lines.entries()) {
			if (!l.branchId) l.branchId = lines[i - 1]?.branchId || branches.current;
		}
	});

	async function addLine() {
		lines.push(newJournalLine());
		await tick();
		document.getElementById(`jl-${lines.at(-1)?.key}-account`)?.focus();
	}

	async function post() {
		checked = true;
		if (lines.some((l) => lineProblem(l))) return;
		busy = true;
		try {
			const j = await api.admin.ledger.journals.create({
				client_id: clientId,
				entry_date: date,
				description: description.trim(),
				lines: journalLines(lines)
			});
			toast.success(mj.posted(j.number));
			void queryClient.invalidateQueries({ queryKey: ['ledger'] });
			await goto(`/journals/${j.id}`, { replace: true });
		} catch (e) {
			toast.error(errorMessage(e));
		} finally {
			busy = false;
		}
	}
</script>

<PageHeader title={mj.newTitle} back={{ href: '/journals', label: mj.back }} />

<LedgerNotice />

<div class="space-y-4">
	<section
		class="grid gap-x-4 gap-y-3 rounded-xl border bg-card p-4 shadow-xs sm:grid-cols-[14rem_minmax(0,1fr)]"
		aria-label={mj.title}
	>
		<div class="space-y-1.5">
			<Label for="ju-date">{ma.date}</Label>
			<Input
				id="ju-date"
				type="date"
				bind:value={date}
				min={stateQ.data?.start_date ?? undefined}
				max={todayJakarta()}
			/>
		</div>
		<div class="space-y-1.5">
			<Label for="ju-about">{mj.about}</Label>
			<Input
				id="ju-about"
				bind:value={description}
				maxlength={300}
				placeholder={mj.descriptionPlaceholder}
			/>
		</div>
	</section>

	<section class="space-y-3 rounded-xl border bg-card p-4 shadow-xs" aria-label={mj.lines}>
		<div class="rounded-lg border">
			<div
				class={cn('hidden border-b px-3 py-2 text-sm font-medium text-muted-foreground', GRID)}
				aria-hidden="true"
			>
				<span>{ma.account}</span>
				{#if branches.known}<span>{m.branches.branch}</span>{/if}
				<span>{mj.memo}</span>
				<span class="text-right">{ma.debit}</span>
				<span class="text-right">{ma.credit}</span>
				<span></span>
			</div>
			<ul>
				{#each lines as line, i (line.key)}
					<li class="border-b px-3 py-2.5 last:border-b-0">
						<div class={cn('grid grid-cols-2 gap-2', GRID)}>
							<div class="col-span-2 space-y-1 md:col-span-1 md:space-y-0">
								<div class="flex items-center justify-between md:contents">
									<label for="jl-{line.key}-account" class={label}>{ma.account}</label>
									{@render remove(i, '-my-1 md:hidden')}
								</div>
								<LedgerAccountSelect
									id="jl-{line.key}-account"
									bind:value={lines[i].accountId}
									{accounts}
									invalid={checked && lineProblem(line) === 'account'}
								/>
							</div>
							{#if branches.known}
								<div class="col-span-2 space-y-1 md:col-span-1 md:space-y-0">
									<label for="jl-{line.key}-branch" class={label}>{m.branches.branch}</label>
									<select
										id="jl-{line.key}-branch"
										bind:value={lines[i].branchId}
										class="{nativeSelect} w-full"
									>
										{#each branches.list as b (b.id)}
											<option value={b.id}>{b.name}</option>
										{/each}
									</select>
								</div>
							{/if}
							<div class="col-span-2 space-y-1 md:col-span-1 md:space-y-0">
								<label for="jl-{line.key}-memo" class={label}>{mj.memo}</label>
								<Input
									id="jl-{line.key}-memo"
									bind:value={lines[i].memo}
									maxlength={200}
									placeholder={mj.memoPlaceholder}
								/>
							</div>
							{@render amount(i, 'debit')}
							{@render amount(i, 'credit')}
							<div class="hidden md:block md:pt-0.5">{@render remove(i, '')}</div>
						</div>
						{#if checked && lineProblem(line)}
							<p class="mt-1.5 text-xs text-destructive">
								{mj.problems[lineProblem(line) ?? 'side']}
							</p>
						{/if}
					</li>
				{/each}
			</ul>
		</div>
		<div class="flex flex-wrap items-center gap-x-4 gap-y-2">
			<Button variant="outline" size="sm" onclick={addLine} disabled={lines.length >= MAX_LINES}>
				<PlusIcon aria-hidden="true" />{mj.addLine}
			</Button>
			<p class="min-w-0 flex-1 basis-60 text-xs text-muted-foreground">{mj.controlledHelp}</p>
		</div>
	</section>

	<DocSummary {busy} {ready} onpost={post}>
		<dl class="space-y-2 text-sm">
			<div class="flex justify-between gap-4">
				<dt class="text-muted-foreground">{ma.debit}</dt>
				<dd class="tabular-nums">{formatLedger(totals.debit)}</dd>
			</div>
			<div class="flex justify-between gap-4">
				<dt class="text-muted-foreground">{ma.credit}</dt>
				<dd class="tabular-nums">{formatLedger(totals.credit)}</dd>
			</div>
			<div class="flex items-center justify-between gap-4 border-t pt-3 text-base font-bold">
				<dt>{mj.difference}</dt>
				<dd class={cn('tabular-nums', totals.difference !== '0' && 'text-destructive')}>
					{#if balanced}
						<Badge variant="success">{mj.balanced}</Badge>
					{:else}
						{formatLedger(totals.difference.replace('-', ''))}
					{/if}
				</dd>
			</div>
		</dl>
	</DocSummary>
</div>

{#snippet amount(i: number, side: 'debit' | 'credit')}
	<div class="space-y-1 md:space-y-0">
		<label for="jl-{lines[i].key}-{side}" class={label}>{ma[side]}</label>
		<Input
			id="jl-{lines[i].key}-{side}"
			inputmode="decimal"
			bind:value={lines[i][side]}
			class="text-right font-mono"
			placeholder="0"
			aria-invalid={checked && ['amount', 'side'].includes(lineProblem(lines[i]) ?? '')}
			oninput={() => {
				// A line has one side: typing in one clears the other.
				if (lines[i][side].trim()) lines[i][side === 'debit' ? 'credit' : 'debit'] = '';
			}}
		/>
	</div>
{/snippet}

{#snippet remove(i: number, className: string)}
	<Button
		type="button"
		variant="ghost"
		size="icon-sm"
		class={cn('text-muted-foreground', className)}
		aria-label={mj.removeLine(i + 1)}
		disabled={lines.length <= 2}
		onclick={() => lines.splice(i, 1)}
	>
		<XIcon aria-hidden="true" />
	</Button>
{/snippet}
