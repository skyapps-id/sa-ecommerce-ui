<script lang="ts">
	import { toast } from 'svelte-sonner';
	import ChevronDownIcon from '@lucide/svelte/icons/chevron-down';
	import DownloadIcon from '@lucide/svelte/icons/download';
	import FileSpreadsheetIcon from '@lucide/svelte/icons/file-spreadsheet';
	import FileTextIcon from '@lucide/svelte/icons/file-text';
	import LoaderCircleIcon from '@lucide/svelte/icons/loader-circle';
	import { buttonVariants } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import * as DropdownMenu from '@sa-ecommerce/ui/components/ui/dropdown-menu/index.js';
	import { errorMessage } from '@sa-ecommerce/ui/api.js';
	import { reportBranch } from '#lib/report-period.svelte.js';
	import { useBranches } from '#lib/branches.svelte.js';
	import { brand } from '@sa-ecommerce/ui/brand.svelte.js';
	import {
		fileName,
		saveSheet,
		TooManyRowsError,
		type SheetFormat,
		type SheetTable
	} from '#lib/export.js';
	import { formatDate } from '#lib/stock.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';

	interface Props {
		title: string;
		/** The day or the first and last day it covers, yyyy-mm-dd. */
		dates: string[];
		/** Builds the rows when they are asked for. */
		table: () => SheetTable | Promise<SheetTable>;
		/** Whose figures; without it the branch chosen on the reports, '' for the whole company. */
		scope?: string;
		/** Nothing to download (yet). */
		disabled?: boolean;
	}
	let { title, dates, table, scope, disabled = false }: Props = $props();
	const m = $derived(t().reports.export);
	const branches = useBranches();
	const of = $derived(scope ?? branches.list.find((b) => b.id === reportBranch.id)?.name ?? '');
	let busy = $state(false);

	async function save(format: SheetFormat) {
		busy = true;
		try {
			const days = [...new Set(dates)].map((d) => formatDate(d, locale.current)).join(' – ');
			const heading = [title, brand.name, of, days].filter(Boolean);
			await saveSheet(
				{ file: fileName(of ? `${title} ${of}` : title, ...dates), heading, ...(await table()) },
				format
			);
		} catch (e) {
			toast.error(e instanceof TooManyRowsError ? m.tooMany : errorMessage(e));
		} finally {
			busy = false;
		}
	}
</script>

<DropdownMenu.Root>
	<DropdownMenu.Trigger
		disabled={disabled || busy}
		class={cn(buttonVariants({ variant: 'outline' }), 'max-sm:w-full sm:ml-auto')}
	>
		{#if busy}
			<LoaderCircleIcon class="animate-spin" aria-hidden="true" />
		{:else}
			<DownloadIcon aria-hidden="true" />
		{/if}
		{m.download}
		<ChevronDownIcon class="text-muted-foreground" aria-hidden="true" />
	</DropdownMenu.Trigger>
	<DropdownMenu.Content align="end" class="w-52">
		<DropdownMenu.Item onSelect={() => save('xlsx')}>
			<FileSpreadsheetIcon aria-hidden="true" />{m.excel}
		</DropdownMenu.Item>
		<DropdownMenu.Item onSelect={() => save('csv')}>
			<FileTextIcon aria-hidden="true" />{m.csv}
		</DropdownMenu.Item>
	</DropdownMenu.Content>
</DropdownMenu.Root>
