<script lang="ts">
	import { toast } from 'svelte-sonner';
	import ImagePlusIcon from '@lucide/svelte/icons/image-plus';
	import ArrowLeftIcon from '@lucide/svelte/icons/arrow-left';
	import ArrowRightIcon from '@lucide/svelte/icons/arrow-right';
	import XIcon from '@lucide/svelte/icons/x';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { api, errorMessage } from '#lib/api.js';

	const MAX_IMAGES = 10;
	const MAX_BYTES = 5 * 1024 * 1024;
	const TYPES = ['image/jpeg', 'image/png', 'image/webp'];

	interface Props {
		images: { url: string; alt: string }[];
	}

	let { images = $bindable() }: Props = $props();

	let uploading = $state(0);
	let fileInput: HTMLInputElement | undefined = $state();

	async function onFiles(event: Event) {
		const input = event.currentTarget as HTMLInputElement;
		const files = [...(input.files ?? [])];
		input.value = '';

		const room = MAX_IMAGES - images.length;
		if (files.length > room) toast.warning(`Maksimal ${MAX_IMAGES} gambar per produk.`);

		for (const file of files.slice(0, Math.max(room, 0))) {
			// Checked here for a quick answer; the server checks the bytes again.
			if (!TYPES.includes(file.type) || file.size > MAX_BYTES) {
				toast.error(`${file.name}: harus JPEG, PNG, atau WebP, maksimal 5 MB.`);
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
	<ul class="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
		{#each images as img, i (img.url)}
			<li class="space-y-1.5 rounded-lg border p-2">
				<div class="relative aspect-square overflow-hidden rounded-md bg-muted">
					<img src={img.url} alt={img.alt} class="size-full object-cover" loading="lazy" />
					{#if i === 0}
						<span
							class="absolute top-1.5 left-1.5 rounded bg-primary px-1.5 py-0.5 text-xs text-primary-foreground"
						>
							Utama
						</span>
					{/if}
				</div>
				<Input
					bind:value={img.alt}
					maxlength={150}
					placeholder="Teks alternatif"
					aria-label="Teks alternatif gambar {i + 1}"
					class="h-8 text-xs"
				/>
				<div class="flex justify-between">
					<div class="flex gap-1">
						<Button
							type="button"
							variant="ghost"
							size="icon-sm"
							disabled={i === 0}
							onclick={() => move(i, -1)}
							aria-label="Geser gambar {i + 1} ke kiri"
						>
							<ArrowLeftIcon aria-hidden="true" />
						</Button>
						<Button
							type="button"
							variant="ghost"
							size="icon-sm"
							disabled={i === images.length - 1}
							onclick={() => move(i, 1)}
							aria-label="Geser gambar {i + 1} ke kanan"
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
						aria-label="Hapus gambar {i + 1}"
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
					<span class="text-xs">{uploading > 0 ? 'Mengunggah…' : 'Tambah gambar'}</span>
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
		JPEG, PNG, atau WebP, maksimal 5 MB. Gambar pertama jadi gambar utama di toko.
	</p>
</div>
