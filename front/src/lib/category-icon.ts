import type { Component } from 'svelte';
import CookingPotIcon from '@lucide/svelte/icons/cooking-pot';
import DumbbellIcon from '@lucide/svelte/icons/dumbbell';
import FootprintsIcon from '@lucide/svelte/icons/footprints';
import GemIcon from '@lucide/svelte/icons/gem';
import GlassesIcon from '@lucide/svelte/icons/glasses';
import HandbagIcon from '@lucide/svelte/icons/handbag';
import HouseIcon from '@lucide/svelte/icons/house';
import PackageIcon from '@lucide/svelte/icons/package';
import ShirtIcon from '@lucide/svelte/icons/shirt';
import SmartphoneIcon from '@lucide/svelte/icons/smartphone';
import SparklesIcon from '@lucide/svelte/icons/sparkles';
import WatchIcon from '@lucide/svelte/icons/watch';

/**
 * Words in a category's slug (any language) and the icon they get. Categories
 * have no image yet, so the storefront picks an icon from the name; the first
 * match wins, so specific words come before general ones.
 */
const RULES: [RegExp, Component][] = [
	[/sepatu|shoe|sandal/, FootprintsIcon],
	[/tas|bag/, HandbagIcon],
	[/perhiasan|jewel|anting/, GemIcon],
	[/kacamata|glasses/, GlassesIcon],
	[/jam|watch/, WatchIcon],
	[/kecantikan|beauty|makeup|skin/, SparklesIcon],
	[/dapur|kitchen/, CookingPotIcon],
	[/rumah|home|dekorasi|decor/, HouseIcon],
	[/handphone|phone|elektronik|electronic/, SmartphoneIcon],
	[/olahraga|sport/, DumbbellIcon],
	[/aksesoris|accessor/, WatchIcon],
	[/wanita|women/, HandbagIcon],
	[/pakaian|fashion|kaos|kemeja|dress|shirt|cloth|wanita|pria/, ShirtIcon]
];

export function categoryIcon(slugs: (string | undefined)[]): Component {
	const text = slugs.filter(Boolean).join(' ');
	return RULES.find(([re]) => re.test(text))?.[1] ?? PackageIcon;
}
