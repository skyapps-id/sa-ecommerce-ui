<script lang="ts">
	import { toast } from 'svelte-sonner';
	import ImagePlusIcon from '@lucide/svelte/icons/image-plus';
	import ArrowLeftIcon from '@lucide/svelte/icons/arrow-left';
	import ArrowRightIcon from '@lucide/svelte/icons/arrow-right';
	import XIcon from '@lucide/svelte/icons/x';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { api, errorMessage } from '@sa-ecommerce/ui/api.js';
	import { t } from '#lib/i18n/locale.svelte.js';

	const MAX_IMAGES = 10;
	const MAX_BYTES = 5 * 1024 * 1024;
	const TYPES = ['image/jpeg', 'image/png', 'image/webp'];

	interface Props {
		images: { url: string; alt: string }[];
	}

	let { images = $bindable() }: Props = $props();

	const m = $derived(t().images);

	let uploading = $state(0);
	let fileInput: HTMLInputElement | undefined = $state();

	async function onFiles(event: Event) {
		const input = event.currentTarget as HTMLInputElement;
		const files = [...(input.files ?? [])];
		input.value = '';

		const room = MAX_IMAGES - images.length;
		if (files.length > room) toast.warning(m.max(MAX_IMAGES));

		for (const file of files.slice(0, Math.max(room, 0))) {
			// Checked here for a quick answer; the server checks the bytes again.
			if (!TYPES.includes(file.type) || file.size > MAX_BYTES) {
				toast.error(m.invalid(file.name));
				continue;
			}
			uploading += 1;
			try {
				const { url } = await api.admin.uploads.image(file);
				images = [...images, { url, alt: '' }];
			} catch (e) {
				toast.error(`${file.name}: ${errorMessage(e)}`);
			} finally {
				uploading -= 1;
			}
		}
	}

	function move(i: number, by: -1 | 1) {
		const next = [...images];
		[next[i], next[i + by]] = [next[i + by], next[i]];
		images = next;
	}

	function remove(i: number) {
		images = images.filter((_, j) => j !== i);
	}
</script>

<div class="space-y-3">
	<ul class="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
		{#each images as img, i (img.url)}
			<li class="space-y-1.5 rounded-lg border p-2">
				<div class="relative aspect-square overflow-hidden rounded-md bg-muted">
					<img src={img.url} alt={img.alt} class="size-full bg-white object-cover" loading="lazy" />
					{#if i === 0}
						<span
							class="absolute top-1.5 left-1.5 rounded bg-primary px-1.5 py-0.5 text-xs text-primary-foreground"
						>
							{m.main}
						</span>
					{/if}
				</div>
				<Input
					bind:value={img.alt}
					maxlength={150}
					placeholder={m.alt}
					aria-label={m.altOf(i + 1)}
					class="text-xs"
				/>
				<div class="flex justify-between">
					<div class="flex gap-1">
						<Button
							type="button"
							variant="ghost"
							size="icon-sm"
							disabled={i === 0}
							onclick={() => move(i, -1)}
							aria-label={m.left(i + 1)}
						>
							<ArrowLeftIcon aria-hidden="true" />
						</Button>
						<Button
							type="button"
							variant="ghost"
							size="icon-sm"
							disabled={i === images.length - 1}
							onclick={() => move(i, 1)}
							aria-label={m.right(i + 1)}
						>
							<ArrowRightIcon aria-hidden="true" />
						</Button>
					</div>
					<Button
						type="button"
						variant="ghost"
						size="icon-sm"
						class="text-destructive hover:text-destructive"
						onclick={() => remove(i)}
						aria-label={m.remove(i + 1)}
					>
						<XIcon aria-hidden="true" />
					</Button>
				</div>
			</li>
		{/each}
		{#if images.length < MAX_IMAGES}
			<li>
				<button
					type="button"
					class="flex aspect-square w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed text-muted-foreground transition-colors hover:border-primary hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:cursor-wait"
					onclick={() => fileInput?.click()}
					disabled={uploading > 0}
				>
					<ImagePlusIcon class="size-6" aria-hidden="true" />
					<span class="text-xs">{uploading > 0 ? m.uploading : m.add}</span>
				</button>
			</li>
		{/if}
	</ul>
	<input
		bind:this={fileInput}
		type="file"
		accept={TYPES.join(',')}
		multiple
		class="hidden"
		onchange={onFiles}
	/>
	<p class="text-xs text-muted-foreground">
		{m.help}
	</p>
</div>
