<script lang="ts">
	let { task, copyText, copiedStates } = $props<any>();

	let uris = $derived(task.files?.[0]?.uris || []);
</script>

<div class="flex flex-col gap-4 text-sm">
	<div class="mb-2 grid grid-cols-1 gap-4 sm:grid-cols-3">
		<div
			class="flex flex-col gap-1 rounded-2xl border border-outline-variant/50 bg-surface-container-highest/40 p-4 backdrop-blur-sm sm:col-span-3"
		>
			<div class="flex items-center justify-between">
				<span class="text-xs font-medium text-on-surface-variant">Primary URL</span>
				<button
					class="cursor-pointer rounded bg-surface-variant/50 px-2 py-0.5 text-xs font-medium text-on-surface-variant transition-colors hover:text-on-surface dark:hover:text-on-surface"
					onclick={() => copyText(task.sourceUrl || task.url || '', 'primaryUrl')}
				>
					{copiedStates['primaryUrl'] ? 'Copied!' : 'Copy'}
				</button>
			</div>
			<span
				class="truncate text-sm font-medium text-on-surface"
				title={task.sourceUrl || task.url || 'None'}>{task.sourceUrl || task.url || 'None'}</span
			>
		</div>
		<div
			class="flex flex-col gap-1 rounded-2xl border border-outline-variant/50 bg-surface-container-highest/40 p-4 backdrop-blur-sm"
		>
			<span class="text-xs font-medium text-on-surface-variant">Mirrors</span>
			<span class="text-sm font-medium text-on-surface">{uris.length}</span>
		</div>
		<div
			class="flex flex-col gap-1 rounded-2xl border border-outline-variant/50 bg-surface-container-highest/40 p-4 backdrop-blur-sm"
		>
			<span class="text-xs font-medium text-on-surface-variant">Used</span>
			<span class="text-sm font-medium text-on-surface"
				>{uris.filter((u: any) => u.status === 'used').length}</span
			>
		</div>
		<div
			class="flex flex-col gap-1 rounded-2xl border border-outline-variant/50 bg-surface-container-highest/40 p-4 backdrop-blur-sm"
		>
			<span class="text-xs font-medium text-on-surface-variant">Waiting</span>
			<span class="text-sm font-medium text-on-surface"
				>{uris.filter((u: any) => u.status === 'waiting').length}</span
			>
		</div>
	</div>

	<div
		class="overflow-x-auto rounded-xl border border-outline-variant/50 bg-surface-container-highest/40"
	>
		<table class="w-full border-collapse text-left">
			<thead class="bg-surface-variant/30 text-xs text-on-surface-variant">
				<tr>
					<th class="px-4 py-3 font-semibold">No.</th>
					<th class="px-4 py-3 font-semibold">URL</th>
					<th class="px-4 py-3 font-semibold">Status</th>
				</tr>
			</thead>
			<tbody class="divide-y divide-outline-variant">
				{#if uris.length > 0}
					{#each uris as uri, ui}
						<tr
							class="transition-colors hover:bg-surface-variant dark:hover:bg-surface-container-highest/20"
						>
							<td class="w-12 px-4 py-3 text-on-surface-variant">{ui + 1}</td>
							<td class="px-4 py-3 break-all text-on-surface">
								<div class="flex items-start gap-2">
									<span>{uri.uri}</span>
									<button
										class="shrink-0 cursor-pointer rounded bg-surface-variant/50 px-2 py-0.5 text-xs font-medium text-on-surface-variant transition-colors hover:text-on-surface dark:hover:text-on-surface"
										onclick={() => copyText(uri.uri, 'source_' + ui)}
									>
										{copiedStates['source_' + ui] ? 'Copied!' : 'Copy'}
									</button>
								</div>
							</td>
							<td class="px-4 py-3 whitespace-nowrap text-on-surface-variant capitalize"
								>{uri.status}</td
							>
						</tr>
					{/each}
				{:else}
					<tr>
						<td colspan="3" class="px-4 py-8 text-center text-on-surface-variant"
							>No sources available</td
						>
					</tr>
				{/if}
			</tbody>
		</table>
	</div>
</div>
