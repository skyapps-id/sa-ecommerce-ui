<script lang="ts">
	import { createMutation, createQuery, useQueryClient } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import type { Category, CategoryInput } from '@sa-ecommerce/api';
	import * as Dialog from '@sa-ecommerce/ui/components/ui/dialog/index.js';
	import HighlightToggle from '#lib/components/products/HighlightToggle.svelte';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { Label } from '@sa-ecommerce/ui/components/ui/label/index.js';
	import { Switch } from '@sa-ecommerce/ui/components/ui/switch/index.js';
	import { api, ApiError, errorMessage } from '@sa-ecommerce/ui/api.js';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import Trash2Icon from '@lucide/svelte/icons/trash-2';
	import {
		MAX_SPECS,
		categorySpecInput,
		emptySpec,
		highlightsFull,
		specErrorKey,
		specRows,
		type SpecRow
	} from '#lib/specs.js';
	import { nativeSelect } from '#lib/stock.js';
	import { t } from '#lib/i18n/locale.svelte.js';

	interface Props {
		open: boolean;
		/** null creates a new category. */
		category: Category | null;
	}

	let { open = $bindable(), category }: Props = $props();

	const queryClient = useQueryClient();

	const m = $derived(t());
	const mc = $derived(m.categories);

	let name = $state('');
	let slug = $state('');
	let nameEn = $state('');
	let slugEn = $state('');
	let parentId = $state('');
	let sortOrder = $state(0);
	let isActive = $state(true);
	let specs = $state<SpecRow[]>([]);
	let fieldErrors = $state<Record<string, string>>({});

	// Reset the form each time the dialog opens.
	$effect(() => {
		if (!open) return;
		name = category?.name ?? '';
		slug = category?.slug ?? '';
		nameEn = category?.translations.en?.name ?? '';
		slugEn = category?.translations.en?.slug ?? '';
		parentId = category?.parent_id ?? '';
		sortOrder = category?.sort_order ?? 0;
		isActive = category?.is_active ?? true;
		specs = specRows(category?.specs ?? []);
		fieldErrors = {};
	});

	// Parent choices: top-level categories, minus the one being edited.
	const parentsQ = createQuery(() => ({
		queryKey: ['categories', 'parents'],
		queryFn: () => api.admin.categories.list({ top_level: true, limit: 100 }),
		enabled: open
	}));
	const parents = $derived((parentsQ.data?.list ?? []).filter((c) => c.id !== category?.id));

	const fieldText = (reason: string) =>
		reason === 'taken'
			? mc.taken
			: reason === "validation failed on 'required'"
				? mc.required
				: reason;

	const save = createMutation(() => ({
		mutationFn: (input: CategoryInput) =>
			category
				? api.admin.categories.update(category.id, input)
				: api.admin.categories.create(input),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ['categories'] });
			toast.success(category ? mc.updated : mc.added);
			open = false;
		},
		onError: (e) => {
			if (e instanceof ApiError && e.details) {
				fieldErrors = Object.fromEntries(
					Object.entries(e.details).map(([k, v]) => [
						specErrorKey(k, specs, 'category'),
						k.startsWith('specs[')
							? m.fields.spec_name
							: k === 'specs'
								? m.fields.specs
								: fieldText(v)
					])
				);
			}
			toast.error(errorMessage(e));
		}
	}));

	function submit(event: SubmitEvent) {
		event.preventDefault();
		fieldErrors = {};
		save.mutate({
			name: name.trim(),
			slug: slug.trim() || undefined,
			parent_id: parentId || undefined,
			sort_order: Number(sortOrder) || 0,
			is_active: isActive,
			// Sent whole every time: emptied fields remove the translation.
			translations: { en: { name: nameEn.trim(), slug: slugEn.trim() } },
			specs: categorySpecInput(specs)
		});
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
		<form onsubmit={submit} class="space-y-4" novalidate>
			<Dialog.Header>
				<Dialog.Title>{category ? mc.editTitle : mc.addTitle}</Dialog.Title>
				<Dialog.Description>{mc.formDescription}</Dialog.Description>
			</Dialog.Header>

			<div class="space-y-1.5">
				<Label for="cat-name">{m.common.name}</Label>
				<Input
					id="cat-name"
					bind:value={name}
					required
					maxlength={100}
					aria-invalid={!!fieldErrors.name}
					aria-describedby={fieldErrors.name ? 'cat-name-error' : undefined}
				/>
				{#if fieldErrors.name}
					<p id="cat-name-error" class="text-xs text-destructive">{fieldErrors.name}</p>
				{/if}
			</div>

			<div class="space-y-1.5">
				<Label for="cat-slug">{m.common.slug}</Label>
				<Input
					id="cat-slug"
					bind:value={slug}
					maxlength={120}
					class="font-mono"
					placeholder={m.common.slugAuto}
					aria-invalid={!!fieldErrors.slug}
					aria-describedby="cat-slug-help{fieldErrors.slug ? ' cat-slug-error' : ''}"
				/>
				<p id="cat-slug-help" class="text-xs text-muted-foreground">
					{mc.slugHelp}
				</p>
				{#if fieldErrors.slug}
					<p id="cat-slug-error" class="text-xs text-destructive">{fieldErrors.slug}</p>
				{/if}
			</div>

			<div class="grid grid-cols-[1fr_7rem] gap-3">
				<div class="space-y-1.5">
					<Label for="cat-parent">{mc.parent}</Label>
					<select
						id="cat-parent"
						bind:value={parentId}
						aria-invalid={!!fieldErrors.parent_id}
						class="{nativeSelect} w-full"
					>
						<option value="">{mc.noParent}</option>
						{#each parents as p (p.id)}
							<option value={p.id}>{p.name}</option>
						{/each}
					</select>
					{#if fieldErrors.parent_id}
						<p class="text-xs text-destructive">{fieldErrors.parent_id}</p>
					{/if}
				</div>
				<div class="space-y-1.5">
					<Label for="cat-sort">{mc.sortOrder}</Label>
					<Input id="cat-sort" type="number" bind:value={sortOrder} class="font-mono" />
				</div>
			</div>

			<fieldset class="space-y-3 rounded-md border p-3">
				<legend class="px-1 text-sm font-medium">{m.common.english}</legend>
				<p class="text-xs text-muted-foreground">{m.common.englishHelp}</p>
				<div class="space-y-1.5">
					<Label for="cat-name-en">{m.common.name}</Label>
					<Input
						id="cat-name-en"
						lang="en"
						bind:value={nameEn}
						maxlength={100}
						aria-invalid={!!fieldErrors['translations.en.name']}
					/>
					{#if fieldErrors['translations.en.name']}
						<p class="text-xs text-destructive">{fieldErrors['translations.en.name']}</p>
					{/if}
				</div>
				<div class="space-y-1.5">
					<Label for="cat-slug-en">{m.common.slug}</Label>
					<Input
						id="cat-slug-en"
						lang="en"
						bind:value={slugEn}
						maxlength={120}
						class="font-mono"
						placeholder={m.common.slugAuto}
						aria-invalid={!!fieldErrors['translations.en.slug']}
						aria-describedby="cat-slug-en-help"
					/>
					<p id="cat-slug-en-help" class="text-xs text-muted-foreground">
						{mc.slugHelpEn}
					</p>
					{#if fieldErrors['translations.en.slug']}
						<p class="text-xs text-destructive">{fieldErrors['translations.en.slug']}</p>
					{/if}
				</div>
			</fieldset>

			<fieldset class="space-y-3 rounded-md border p-3">
				<legend class="px-1 text-sm font-medium">{m.specs.columns}</legend>
				<p class="text-xs text-muted-foreground">
					{m.specs.columnsHelp}
					{m.specs.highlightColumnHelp}
				</p>
				{#if specs.length}
					<div class="space-y-2">
						<div
							class="grid grid-cols-[1fr_1fr_2rem_2rem] gap-2 text-xs font-medium text-muted-foreground"
							aria-hidden="true"
						>
							<span>{m.specs.name}</span><span>{m.specs.nameEn}</span>
						</div>
						{#each specs as row, i (i)}
							<div class="grid grid-cols-[1fr_1fr_2rem_2rem] items-center gap-2">
								<Input
									bind:value={row.name}
									maxlength={60}
									placeholder={m.specs.namePlaceholder}
									aria-label="{m.specs.name} {i + 1}"
									aria-invalid={!!fieldErrors[`specs[${i}].name`]}
								/>
								<Input
									lang="en"
									bind:value={row.nameEn}
									maxlength={60}
									placeholder={row.name}
									aria-label="{m.specs.nameEn} {i + 1}"
								/>
								<HighlightToggle
									bind:pressed={row.highlight}
									full={highlightsFull(specs)}
									name={row.name || String(i + 1)}
								/>
								<Button
									type="button"
									variant="ghost"
									size="icon-sm"
									class="text-destructive hover:text-destructive"
									aria-label={m.specs.remove(row.name || String(i + 1))}
									onclick={() => (specs = specs.filter((_, j) => j !== i))}
								>
									<Trash2Icon aria-hidden="true" />
								</Button>
								{#if fieldErrors[`specs[${i}].name`]}
									<p class="col-span-4 text-xs text-destructive">
										{fieldErrors[`specs[${i}].name`]}
									</p>
								{/if}
							</div>
						{/each}
					</div>
				{/if}
				{#if specs.length < MAX_SPECS}
					<Button
						type="button"
						variant="outline"
						size="sm"
						onclick={() => (specs = [...specs, emptySpec()])}
					>
						<PlusIcon aria-hidden="true" />
						{m.specs.addColumn}
					</Button>
				{/if}
				{#if fieldErrors.specs}<p class="text-xs text-destructive">{fieldErrors.specs}</p>{/if}
			</fieldset>

			<div class="flex items-center justify-between rounded-md border p-3">
				<div>
					<Label for="cat-active">{m.common.active}</Label>
					<p class="text-xs text-muted-foreground">{mc.activeHelp}</p>
				</div>
				<Switch id="cat-active" bind:checked={isActive} />
			</div>

			<Dialog.Footer>
				<Button type="button" variant="outline" onclick={() => (open = false)}>
					{m.common.cancel}
				</Button>
				<Button type="submit" disabled={save.isPending}>
					{save.isPending ? m.common.saving : m.common.save}
				</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>
