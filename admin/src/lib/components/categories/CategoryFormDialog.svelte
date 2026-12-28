<script lang="ts">
	import { createMutation, createQuery, useQueryClient } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import type { Category, CategoryInput } from '@sa-ecommerce/api';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import { Switch } from '#lib/components/ui/switch/index.js';
	import { api, ApiError, errorMessage } from '#lib/api.js';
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
					Object.entries(e.details).map(([k, v]) => [k, fieldText(v)])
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
			translations: { en: { name: nameEn.trim(), slug: slugEn.trim() } }
		});
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="sm:max-w-md">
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
						class="h-10 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-invalid:border-destructive dark:bg-input/30"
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
