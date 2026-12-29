<script lang="ts">
	import * as Table from '#lib/components/ui/table/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import { errorMessage } from '#lib/api.js';

	interface Props {
		cols: number;
		pending: boolean;
		error: unknown;
		empty: string;
	}
	let { cols, pending, error, empty }: Props = $props();
</script>

<!-- Table body rows while there is no data to show: loading, failed, or empty. -->
{#if pending}
	{#each { length: 4 }, i (i)}
		<Table.Row>
			<Table.Cell colspan={cols}><Skeleton class="h-9 w-full" /></Table.Cell>
		</Table.Row>
	{/each}
{:else}
	<Table.Row>
		<Table.Cell
			colspan={cols}
			class="py-10 text-center whitespace-normal {error
				? 'text-destructive'
				: 'text-muted-foreground'}"
		>
			{error ? errorMessage(error) : empty}
		</Table.Cell>
	</Table.Row>
{/if}
