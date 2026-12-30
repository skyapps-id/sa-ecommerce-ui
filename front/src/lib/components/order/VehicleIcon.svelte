<script lang="ts">
	import type { OrderDriver } from '@sa-ecommerce/api';
	import car from '#lib/assets/vehicles/car.webp';
	import motorcycle from '#lib/assets/vehicles/motorcycle.webp';
	import van from '#lib/assets/vehicles/van.webp';

	/** What the driver rides; it faces right. Its name is always written beside it. */
	let { vehicle, class: className }: { vehicle: OrderDriver['vehicle']; class?: string } = $props();

	const pictures = { motorcycle, car, van };
</script>

<img src={pictures[vehicle]} alt="" width="192" height="192" draggable="false" class={className} />
