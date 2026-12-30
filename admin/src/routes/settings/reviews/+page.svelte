<script lang="ts">
	import { createMutation, createQuery, useQueryClient } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import MessageSquareTextIcon from '@lucide/svelte/icons/message-square-text';
	import SettingsCard from '#lib/components/settings/SettingsCard.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import { Switch } from '#lib/components/ui/switch/index.js';
	import { api, errorMessage } from '#lib/api.js';
	import { t } from '#lib/i18n/locale.svelte.js';

	const queryClient = useQueryClient();
	const m = $derived(t());
	const mr = $derived(m.reviews);

	const KEY = ['settings', 'reviews'];
	const settingsQ = createQuery(() => ({
		queryKey: KEY,
		queryFn: () => api.admin.settings.reviews()
	}));

	// One switch: it saves by itself.
	const save = createMutation(() => ({
		mutationFn: (enabled: boolean) => api.admin.settings.saveReviews({ enabled }),
		onSuccess: (s) => {
			queryClient.setQueryData(KEY, s);
			toast.success(s.enabled ? mr.turnedOn : mr.turnedOff);
		},
		onError: (e) => toast.error(errorMessage(e))
	}));
	const enabled = $derived(save.isPending ? save.variables : (settingsQ.data?.enabled ?? false));
</script>

{#if settingsQ.isError}
	<div class="rounded-xl border border-destructive/30 bg-destructive/5 p-6 text-sm">
		<p class="text-destructive">{errorMessage(settingsQ.error)}</p>
		<Button variant="outline" class="mt-3" onclick={() => settingsQ.refetch()}>
			{m.common.retry}
		</Button>
	</div>
{:else if settingsQ.isPending}
	<Skeleton class="h-44 w-full rounded-xl" />
{:else}
	<SettingsCard
		id="sec-reviews"
		icon={MessageSquareTextIcon}
		title={mr.settingsTitle}
		help={mr.settingsNote}
	>
		<div class="flex items-start justify-between gap-4 rounded-lg border p-4">
			<div class="min-w-0">
				<Label for="reviews-enabled">{mr.enabled}</Label>
				<p id="reviews-enabled-note" class="mt-1 text-xs text-muted-foreground">
					{mr.enabledHelp}
				</p>
			</div>
			<Switch
				id="reviews-enabled"
				bind:checked={() => enabled, (v) => save.mutate(v)}
				disabled={save.isPending}
				aria-describedby="reviews-enabled-note"
			/>
		</div>
	</SettingsCard>
{/if}
