<script lang="ts" module>
	import type { Region } from '@sa-ecommerce/api';
	import { api } from '@sa-ecommerce/ui/api.js';

	// Region lists never change while the admin is open: fetch each once.
	const cache = new Map<string, Promise<Region[]>>();

	function children(parent: string): Promise<Region[]> {
		let p = cache.get(parent);
		if (!p) {
			p = (parent ? api.regions.children(parent) : api.regions.provinces()).then((r) => r.list);
			p.catch(() => cache.delete(parent));
			cache.set(parent, p);
		}
		return p;
	}

	/** 32.73.01.1002 → 32, 32.73, 32.73.01, 32.73.01.1002 */
	function pathCodes(code: string): string[] {
		if (!code) return [];
		const parts = code.split('.');
		return parts.map((_, i) => parts.slice(0, i + 1).join('.'));
	}
</script>

<script lang="ts">
	import { t } from '#lib/i18n/locale.svelte.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';

	interface Props {
		id: string;
		/** The deepest region chosen. */
		value: string;
		/** A village is required (an address); otherwise any level will do (an area). */
		village?: boolean;
		invalid?: boolean;
		describedby?: string;
		/** A village was picked, e.g. to fill in its postal code. */
		onvillage?: (village: Region) => void;
		/** Out: the chosen city's centre as [lat, lng], e.g. to aim a map. */
		center?: [number, number] | null;
		/** Extra classes for the grid, e.g. to change its columns. */
		class?: string;
	}

	let {
		id,
		value = $bindable(),
		village = false,
		invalid,
		describedby,
		onvillage,
		center = $bindable(null),
		class: klass
	}: Props = $props();

	const m = $derived(t().shipping);
	const codes = $derived(pathCodes(value));
	let lists = $state<(Region[] | null)[]>([null, null, null, null]);

	$effect(() => {
		const path = codes;
		children('')
			.then((l) => {
				lists[0] = l;
			})
			.catch(() => {});
		for (let i = 0; i < 3; i++) {
			const c = path[i];
			if (!c) {
				lists[i + 1] = null;
				continue;
			}
			children(c)
				.then((l) => {
					if (pathCodes(value)[i] === c) lists[i + 1] = l;
				})
				.catch(() => {});
		}
	});

	// Province and city rows carry their centre; prefer the city's.
	$effect(() => {
		const city = lists[1]?.find((r) => r.code === codes[1]);
		const province = lists[0]?.find((r) => r.code === codes[0]);
		const r = city ?? province;
		const next: [number, number] | null =
			r?.latitude != null && r?.longitude != null ? [r.latitude, r.longitude] : null;
		if (next?.join() !== center?.join()) center = next;
	});

	function choose(level: number, code: string) {
		value = code || (level > 0 ? codes[level - 1] : '');
		if (level === 3 && code) {
			const r = lists[3]?.find((x) => x.code === code);
			if (r) onvillage?.(r);
		}
	}
</script>

<!-- Every level keeps its slot, disabled until its parent is chosen, so rows line up. -->
<div
	class={cn('grid gap-2 sm:grid-cols-2 xl:grid-cols-4', klass)}
	role="group"
	aria-describedby={describedby}
>
	{#each lists as list, i (i)}
		<select
			id={i === 0 ? id : `${id}-${i}`}
			aria-label={m.choose(m.levels[i])}
			aria-invalid={invalid ? true : undefined}
			disabled={i > 0 && !list}
			value={codes[i] ?? ''}
			onchange={(e) => choose(i, e.currentTarget.value)}
			class={cn(
				'h-9 w-full min-w-0 truncate rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive dark:bg-input/30',
				!codes[i] && 'text-muted-foreground'
			)}
		>
			<option value="">
				{i === 0 || village ? m.choose(m.levels[i]) : m.any(m.levels[i])}
			</option>
			{#each list ?? [] as r (r.code)}
				<option value={r.code}>{r.name}</option>
			{/each}
		</select>
	{/each}
</div>
