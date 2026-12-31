<script lang="ts">
	import StarIcon from '@lucide/svelte/icons/star';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { t } from '#lib/i18n/locale.svelte.js';

	interface Props {
		pressed: boolean;
		/** No room for another one. */
		full: boolean;
		name: string;
	}

	let { pressed = $bindable(), full, name }: Props = $props();

	const m = $derived(t().specs);
	const blocked = $derived(full && !pressed);
	const label = $derived(pressed ? m.unhighlight(name) : m.highlight(name));
</script>

<Button
	type="button"
	variant="ghost"
	size="icon-sm"
	class={pressed ? 'text-amber-500 hover:text-amber-500' : 'text-muted-foreground'}
	aria-pressed={pressed}
	aria-label={label}
	title={blocked ? m.highlightsFull : label}
	disabled={blocked}
	onclick={() => (pressed = !pressed)}
>
	<StarIcon class={pressed ? 'fill-current' : ''} aria-hidden="true" />
</Button>
