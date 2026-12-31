<script lang="ts">
	import type { ImportKind } from '@sa-ecommerce/api';
	import UploadIcon from '@lucide/svelte/icons/upload';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { t } from '#lib/i18n/locale.svelte.js';
	import ImportDialog from './ImportDialog.svelte';

	let { kind, opnameId }: { kind: ImportKind; opnameId?: string } = $props();
	let open = $state(false);
</script>

<Button variant="outline" onclick={() => (open = true)}>
	<UploadIcon aria-hidden="true" />{t().imports.button}
</Button>
<ImportDialog bind:open {kind} {opnameId} />
