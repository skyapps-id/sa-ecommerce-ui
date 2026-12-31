<script lang="ts">
	import { toast } from 'svelte-sonner';
	import ImagePlusIcon from '@lucide/svelte/icons/image-plus';
	import XIcon from '@lucide/svelte/icons/x';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { api, errorMessage } from '@sa-ecommerce/ui/api.js';
	import { t } from '#lib/i18n/locale.svelte.js';

	const MAX_BYTES = 5 * 1024 * 1024;
	const TYPES = ['image/jpeg', 'image/png', 'image/webp'];

	interface Props {
		/** The uploaded image's URL; '' when none. */
		value: string;
		id: string;
		label: string;
		help: string;
		/** Tailwind aspect class matching the storefront slot. */
		aspect: string;
		error?: string;
		/** 'contain' shows the whole image, for logos; 'cover' fills the slot. */
		fit?: 'cover' | 'contain';
	}

	let { value = $bindable(), id, label, help, aspect, error, fit = 'cover' }: Props = $props();

	const m = $derived(t().banners);

	let uploading = $state(false);
	let fileInput: HTMLInputElement | undefined = $state();

	async function onFile(event: Event) {
		const input = event.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		input.value = '';
		if (!file) return;
		// Checked here for a quick answer; the server checks the bytes again.
		if (!TYPES.includes(file.type) || file.size > MAX_BYTES) {
			toast.error(m.invalidImage);
			return;
		}
		uploading = true;
		try {
			value = (await api.admin.uploads.image(file)).url;
		} catch (e) {
			toast.error(errorMessage(e));
		} finally {
			uploading = false;
		}
	}
</script>

<div class="space-y-1.5">
	<span id="{id}-label" class="text-sm leading-none font-medium">{label}</span>
	{#if value}
		<div class="overflow-hidden rounded-lg border bg-muted {aspect}">
			<img
				src={value}
				alt=""
				class="size-full {fit === 'contain' ? 'object-contain' : 'object-cover'}"
			/>
		</div>
		<div class="flex flex-wrap gap-2">
			<Button
				type="button"
				variant="outline"
				size="sm"
				disabled={uploading}
				onclick={() => fileInput?.click()}
				aria-describedby="{id}-label"
			>
				<ImagePlusIcon aria-hidden="true" />
				{uploading ? m.uploading : m.replace}
			</Button>
			<Button
				type="button"
				variant="ghost"
				size="sm"
				class="text-destructive hover:text-destructive"
				onclick={() => (value = '')}
				aria-describedby="{id}-label"
			>
				<XIcon aria-hidden="true" />
				{m.removeImage}
			</Button>
		</div>
	{:else}
		<button
			type="button"
			class="flex w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed text-muted-foreground transition-colors hover:border-primary hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:cursor-wait {error
				? 'border-destructive'
				: ''} {aspect}"
			onclick={() => fileInput?.click()}
			disabled={uploading}
			aria-describedby="{id}-label {id}-help{error ? ` ${id}-error` : ''}"
		>
			<ImagePlusIcon class="size-6" aria-hidden="true" />
			<span class="text-xs font-medium">{uploading ? m.uploading : m.upload}</span>
		</button>
	{/if}
	<p id="{id}-help" class="text-xs text-muted-foreground">{help}</p>
	{#if error}
		<p id="{id}-error" class="text-xs text-destructive">{error}</p>
	{/if}
	<input
		bind:this={fileInput}
		type="file"
		accept={TYPES.join(',')}
		class="hidden"
		tabindex="-1"
		onchange={onFile}
	/>
</div>
