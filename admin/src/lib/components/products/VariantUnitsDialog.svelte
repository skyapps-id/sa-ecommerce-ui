<script lang="ts">
	import XIcon from '@lucide/svelte/icons/x';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import type { Unit } from '@sa-ecommerce/api';
	import * as Dialog from '@sa-ecommerce/ui/components/ui/dialog/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { Label } from '@sa-ecommerce/ui/components/ui/label/index.js';
	import type { VariantRow } from '#lib/products.js';
	import { nativeSelect } from '#lib/stock.js';
	import { t } from '#lib/i18n/locale.svelte.js';

	interface Props {
		open: boolean;
		row: VariantRow | null;
		label: string;
		units: Unit[];
		locked: boolean;
		errors: Record<string, string>;
		index: number;
	}

	let { open = $bindable(), row, label, units, locked, errors, index }: Props = $props();
	const mf = $derived(t().productForm);
	const MAX = 5;

	const pcs = $derived(units.find((u) => u.code === 'PCS'));
	const baseId = $derived(row?.unitId || pcs?.id || '');
	const baseCode = $derived(units.find((u) => u.id === baseId)?.code ?? 'PCS');
	const codeOf = (id: string) => units.find((u) => u.id === id)?.code ?? '';
	const choices = $derived(units.filter((u) => u.is_active && u.id !== baseId));
	const err = (key: string) => errors[`variants[${index}].${key}`];
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="sm:max-w-md">
		<Dialog.Header>
			<Dialog.Title>{mf.unitsOf(label)}</Dialog.Title>
			{#if locked}<Dialog.Description>{mf.lockedNote}</Dialog.Description>{/if}
		</Dialog.Header>
		{#if row}
			<div class="space-y-4">
				<div class="space-y-1.5">
					<Label for="vu-base">{mf.baseUnit}</Label>
					<select
						id="vu-base"
						class="{nativeSelect} w-full"
						value={baseId}
						disabled={locked}
						onchange={(e) => {
							row.unitId = e.currentTarget.value;
							row.units = row.units.filter((u) => u.unitId !== row.unitId);
						}}
					>
						{#each units.filter((u) => u.is_active || u.id === baseId) as u (u.id)}
							<option value={u.id}>{u.code} · {u.name}</option>
						{/each}
					</select>
					<p class="text-xs text-muted-foreground">{mf.baseUnitHelp}</p>
					{#if err('unit_id')}<p class="text-xs text-destructive">{err('unit_id')}</p>{/if}
				</div>
				<fieldset class="space-y-2">
					<legend class="text-sm font-medium">{mf.extraUnits}</legend>
					<p class="text-xs text-muted-foreground">{mf.extraUnitsHelp}</p>
					{#each row.units as u, j (j)}
						<div class="flex items-center gap-2">
							<select
								bind:value={u.unitId}
								class="{nativeSelect} w-32"
								disabled={locked}
								aria-label={mf.unit}
							>
								<option value="" disabled>{mf.pickUnit}</option>
								{#each choices as c (c.id)}
									<option
										value={c.id}
										disabled={row.units.some((x, k) => k !== j && x.unitId === c.id)}
									>
										{c.code}
									</option>
								{/each}
							</select>
							<span class="text-sm text-muted-foreground">=</span>
							<Input
								bind:value={u.factor}
								inputmode="decimal"
								class="w-24 font-mono"
								disabled={locked}
								aria-label={mf.factorOf(codeOf(u.unitId))}
							/>
							<span class="text-sm text-muted-foreground">{baseCode}</span>
							<Button
								variant="ghost"
								size="icon-sm"
								class="ml-auto text-muted-foreground"
								disabled={locked}
								aria-label={mf.removeUnit(codeOf(u.unitId))}
								onclick={() => row.units.splice(j, 1)}
							>
								<XIcon aria-hidden="true" />
							</Button>
						</div>
					{/each}
					{#if err('units')}<p class="text-xs text-destructive">{err('units')}</p>{/if}
					{#each Object.entries(errors).filter( ([k]) => k.startsWith(`variants[${index}].units[`) ) as [k, v] (k)}
						<p class="text-xs text-destructive">{v}</p>
					{/each}
					{#if !locked && row.units.length < MAX}
						<Button
							variant="outline"
							size="sm"
							onclick={() => row.units.push({ unitId: '', factor: '' })}
						>
							<PlusIcon aria-hidden="true" />{mf.addUnit}
						</Button>
					{/if}
				</fieldset>
			</div>
		{/if}
		<Dialog.Footer>
			<Button onclick={() => (open = false)}>{mf.unitsDone}</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>
