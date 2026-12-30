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
import Tag from '@lucide/svelte/icons/tag';
import Weight from '@lucide/svelte/icons/weight';
import Zap from '@lucide/svelte/icons/zap';

// Names are free text in either language; the first match wins.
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

/** The icon of a highlighted specification, by its name. */
export const specIcon = (name: string): Component =>
	KINDS.find(([pattern]) => pattern.test(name))?.[1] ?? Tag;
