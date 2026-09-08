<script lang="ts">
	let { task, copyText, copiedStates } = $props<any>();

	let announceList = $derived(task.bittorrent?.announceList || []);
</script>

<div
	class="flex flex-col gap-4 overflow-x-auto rounded-xl border border-outline-variant/50 bg-surface-container-highest/40 text-sm"
>
	<table class="w-full border-collapse text-left">
		<thead class="bg-surface-variant/30 text-xs text-on-surface-variant">
			<tr>
				<th class="px-4 py-3 font-semibold">No.</th>
				<th class="px-4 py-3 font-semibold">URL</th>
				<th class="px-4 py-3 font-semibold">Protocol</th>
				<th class="px-4 py-3 font-semibold">Status</th>
			</tr>
		</thead>
		<tbody class="divide-y divide-outline-variant">
			{#if announceList.length > 0}
				{#each announceList as announceGroup, ai}
					{#each announceGroup as url, ui}
						{@const flatIndex =
							announceList
								.slice(0, ai)
								.reduce((acc: number, group: string[]) => acc + group.length, 0) +
							ui +
							1}
						<tr
							class="transition-colors hover:bg-surface-variant dark:hover:bg-surface-container-highest/20"
						>
							<td class="w-12 px-4 py-3 text-on-surface-variant">{flatIndex}</td>
							<td class="px-4 py-3 break-all text-on-surface">
								<div class="flex items-start gap-2">
									<span>{url}</span>
									<button
										class="shrink-0 cursor-pointer rounded bg-surface-variant/50 px-2 py-0.5 text-xs font-medium text-on-surface-variant transition-colors hover:text-on-surface dark:hover:text-on-surface"
										onclick={() => copyText(url, 'tracker_' + flatIndex)}
									>
										{copiedStates['tracker_' + flatIndex] ? 'Copied!' : 'Copy'}
									</button>
								</div>
							</td>
							<td class="px-4 py-3 whitespace-nowrap text-on-surface-variant"
								>{url.split(':')[0]}</td
							>
							<td class="px-4 py-3 whitespace-nowrap text-on-surface-variant">
								<span
									class="inline-flex items-center rounded bg-surface-variant/50 px-2 py-0.5 text-xs font-medium text-on-surface-variant"
								>
									Not probed
								</span>
							</td>
						</tr>
					{/each}
				{/each}
			{:else}
				<tr>
					<td colspan="4" class="px-4 py-8 text-center text-on-surface-variant"
						>No trackers available</td
					>
				</tr>
			{/if}
		</tbody>
	</table>
</div>
