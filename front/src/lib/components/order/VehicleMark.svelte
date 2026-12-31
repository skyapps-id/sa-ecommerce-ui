<script lang="ts">
	import type { OrderDriver } from '@sa-ecommerce/api';
	import car from '#lib/assets/vehicles/car-turn.webp';
	import motorcycle from '#lib/assets/vehicles/motorcycle-turn.webp';
	import van from '#lib/assets/vehicles/van-turn.webp';

	interface Props {
		vehicle: OrderDriver['vehicle'];
		/** Degrees clockwise from north. */
		heading: number;
	}
	let { vehicle, heading }: Props = $props();

	// Each sheet has the vehicle in 24 headings, north first, clockwise, 6 a row.
	const sheets = { motorcycle, car, van };
	const target = $derived(Math.round(heading / 15) % 24);
	let shown = $state<number | null>(null);
	const frame = $derived(shown ?? target);

	// Turns through the headings between, the short way round.
	$effect(() => {
		const from = frame;
		const way = (target - from + 24) % 24;
		if (!way) return;
		const timer = setTimeout(() => (shown = (from + (way <= 12 ? 1 : 23)) % 24), 40);
		return () => clearTimeout(timer);
	});
</script>

<span
	class="vehicle-turn"
	style:background-image="url({sheets[vehicle]})"
	style:background-position="{(frame % 6) * 20}% {(Math.floor(frame / 6) * 100) / 3}%"
></span>
