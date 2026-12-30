<script lang="ts">
	import type { OrderDriver } from '@sa-ecommerce/api';
	import MessageCircle from '@lucide/svelte/icons/message-circle';
	import Phone from '@lucide/svelte/icons/phone';
	import { Button } from '#lib/components/ui/button/index.js';
	import { t } from '#lib/i18n/page.js';
	import { whatsappUrl } from '#lib/store.js';
	import VehicleIcon from './VehicleIcon.svelte';

	/** Who brings the order, and how to reach them. */
	let { driver, orderNo }: { driver: OrderDriver; orderNo: string } = $props();

	const m = $derived(t().orders.driver);
	const chat = $derived(
		`${whatsappUrl(driver.phone)}?text=${encodeURIComponent(m.chatText(driver.name, orderNo))}`
	);
</script>

{#snippet reach()}
	<Button href={chat} target="_blank" rel="noopener" class="h-12 min-w-0 flex-1 text-base">
		<MessageCircle aria-hidden="true" /><span class="truncate">{m.chat(driver.name)}</span>
	</Button>
	<Button
		href="tel:{driver.phone.replace(/[^\d+]/g, '')}"
		variant="outline"
		size="icon"
		class="size-12 shrink-0 bg-card"
		aria-label={m.call(driver.name)}
	>
		<Phone aria-hidden="true" />
	</Button>
{/snippet}

<div class="flex min-w-0 flex-col gap-4 rounded-xl bg-card p-4">
	<div class="flex items-center gap-4">
		<span
			class="grid size-14 shrink-0 place-items-center rounded-xl bg-secondary"
			aria-hidden="true"
		>
			<VehicleIcon vehicle={driver.vehicle} class="size-12" />
		</span>
		<div class="min-w-0 flex-1">
			<p class="text-base font-semibold wrap-break-word">{driver.name}</p>
			<p class="text-note text-muted-foreground">
				{[m.vehicles[driver.vehicle], driver.plate_no].filter(Boolean).join(' · ')}
			</p>
		</div>
	</div>
	<div class="hidden gap-2 lg:flex">{@render reach()}</div>
</div>

<!-- On a phone they are where the thumb is. -->
<div
	class="fixed inset-x-0 bottom-0 z-30 flex gap-2 border-t bg-background/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur lg:hidden"
>
	{@render reach()}
</div>
