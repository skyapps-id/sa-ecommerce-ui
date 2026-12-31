<script lang="ts">
	import { createMutation } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import NavigationIcon from '@lucide/svelte/icons/navigation';
	import type { Trip, TripStop } from '@sa-ecommerce/api';
	import { api, errorMessage } from '@sa-ecommerce/ui/api.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { t } from '@sa-ecommerce/ui/i18n/locale.svelte.js';

	interface Props {
		trip: Trip;
		stop: TripStop;
		variant?: 'default' | 'outline';
		onDone: (t: Trip) => void;
		onStale: () => void;
	}
	/** Makes this stop the one they drive to. */
	let { trip, stop, variant = 'outline', onDone, onStale }: Props = $props();
	const mv = $derived(t().delivery.drive);
	const head = createMutation(() => ({
		mutationFn: () => api.admin.delivery.head(trip.id, stop.id),
		onSuccess: onDone,
		onError: (e) => {
			toast.error(errorMessage(e));
			onStale();
		}
	}));
</script>

<Button {variant} class="h-12 w-full" disabled={head.isPending} onclick={() => head.mutate()}>
	<NavigationIcon aria-hidden="true" />{stop.status === 'failed' ? mv.again : mv.head}
</Button>
