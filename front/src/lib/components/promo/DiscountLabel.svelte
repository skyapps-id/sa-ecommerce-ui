<script lang="ts">
	let { label, detail = '' }: { label: string; detail?: string } = $props();
</script>

<!-- What a discount is, then which promotion or voucher gave it. -->
{label}
{#if detail}
	<span class="block text-xs wrap-break-word text-muted-foreground">{detail}</span>
{/if}
