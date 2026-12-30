import type { Spec } from '@sa-ecommerce/api';
import type { Component } from 'svelte';
import BatteryCharging from '@lucide/svelte/icons/battery-charging';
import Camera from '@lucide/svelte/icons/camera';
import Cpu from '@lucide/svelte/icons/cpu';
import Droplets from '@lucide/svelte/icons/droplets';
import HardDrive from '@lucide/svelte/icons/hard-drive';
import Layers from '@lucide/svelte/icons/layers';
import MemoryStick from '@lucide/svelte/icons/memory-stick';
import Palette from '@lucide/svelte/icons/palette';
import Ruler from '@lucide/svelte/icons/ruler';
import ShieldCheck from '@lucide/svelte/icons/shield-check';
import Signal from '@lucide/svelte/icons/signal';
import Smartphone from '@lucide/svelte/icons/smartphone';
import Weight from '@lucide/svelte/icons/weight';
import Zap from '@lucide/svelte/icons/zap';

// Names are free text in either language; the first match wins, and the order is
// also what shoppers look for first.
const KINDS: [RegExp, Component][] = [
	[/\b(layar|display|screen)\b/i, Smartphone],
	[/\bram\b/i, MemoryStick],
	[/\b(baterai|battery)\b/i, BatteryCharging],
	[/\b(kamera|camera)\b/i, Camera],
	[/\b(prosesor|processor|chipset|cpu)\b/i, Cpu],
	[/\b(memori|storage|penyimpanan)\b/i, HardDrive],
	[/\b(daya|power|watt|tegangan|voltage)\b/i, Zap],
	[/\b(kapasitas|capacity|volume)\b/i, Droplets],
	[/\b(bahan|material)\b/i, Layers],
	[/\b(ukuran|dimensi|size|dimensions?)\b/i, Ruler],
	[/\b(garansi|warranty)\b/i, ShieldCheck],
	[/\b(berat|weight)\b/i, Weight],
	[/\b(warna|colou?r)\b/i, Palette],
	[/\b(jaringan|network)\b/i, Signal]
];

/** Up to four specifications that lead the list as tiles, one of each known kind.
 * Fewer than two would look stray, so then there are none. */
export function specHighlights(specs: Spec[], max = 4): { spec: Spec; icon: Component }[] {
	const found: { spec: Spec; icon: Component }[] = [];
	const used = new Set<Spec>();
	for (const [pattern, icon] of KINDS) {
		const spec = specs.find((s) => !used.has(s) && pattern.test(s.name));
		if (!spec) continue;
		used.add(spec);
		found.push({ spec, icon });
		if (found.length === max) break;
	}
	return found.length < 2 ? [] : found;
}
