<script lang="ts">
	import { DEFAULT_THEME_COLOR } from '@sa-ecommerce/api';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { t } from '#lib/i18n/locale.svelte.js';

	interface Props {
		id: string;
		/** What is typed so far. */
		value: string;
		/** The last readable colour, for the picker. */
		color: string;
		invalid: boolean;
		describedby?: string;
		label?: string;
		onpick: (hex: string) => void;
		ontype: (text: string) => void;
	}
	let { id, value, color, invalid, describedby, label, onpick, ontype }: Props = $props();

	const m = $derived(t().storeSettings);
</script>

<div class="flex gap-2">
	<input
		type="color"
		value={color}
		oninput={(e) => onpick(e.currentTarget.value)}
		aria-label={label ? `${m.colorPick}: ${label}` : m.colorPick}
		class="h-9 w-14 shrink-0 cursor-pointer rounded-md border border-input bg-background p-1"
	/>
	<Input
		{id}
		{value}
		oninput={(e) => ontype(e.currentTarget.value)}
		maxlength={7}
		placeholder={DEFAULT_THEME_COLOR}
		spellcheck={false}
		autocomplete="off"
		class="font-mono"
		aria-label={label}
		aria-invalid={invalid}
		aria-describedby={describedby}
	/>
</div>
