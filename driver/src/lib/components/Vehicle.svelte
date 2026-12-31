<script lang="ts">
	import type { VehicleKind } from '@sa-ecommerce/api';
	import VehicleMark from '@sa-ecommerce/ui/components/delivery/VehicleMark.svelte';

	/** The driver's vehicle as a picture. */
	let { vehicle = 'motorcycle', heading = 240 }: { vehicle?: VehicleKind; heading?: number } =
		$props();
</script>

<span class="vehicle-big block shrink-0" aria-hidden="true">
	<VehicleMark {vehicle} {heading} />
</span>
