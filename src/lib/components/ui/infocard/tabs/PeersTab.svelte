<script lang="ts">
	let { peers, onlySeeders = false, copyText, copiedStates } = $props<any>();

	let displayPeers = $derived(onlySeeders ? peers.filter((p: any) => p.seeder === 'true') : peers);
	let prefix = $derived(onlySeeders ? 'seed_' : 'peer_');
</script>

<div
	class="flex flex-col gap-4 overflow-x-auto rounded-xl border border-outline-variant/50 bg-surface-container-highest/40 text-sm"
>
	<table class="w-full border-collapse text-left">
		<thead class="bg-surface-variant/30 text-xs text-on-surface-variant">
			<tr>
				<th class="px-4 py-3 font-semibold">No.</th>
				<th class="px-4 py-3 font-semibold">Host</th>
				<th class="px-4 py-3 font-semibold">Client</th>
				<th class="px-4 py-3 font-semibold">Progress</th>
				<th class="px-4 py-3 font-semibold">Download</th>
				<th class="px-4 py-3 font-semibold">Upload</th>
				<th class="px-4 py-3 font-semibold">Flags</th>
				{#if !onlySeeders}
					<th class="px-4 py-3 font-semibold">Seeder</th>
				{/if}
			</tr>
		</thead>
		<tbody class="divide-y divide-outline-variant">
			{#if displayPeers.length > 0}
				{#each displayPeers as peer, pi}
					<tr
						class="transition-colors hover:bg-surface-variant dark:hover:bg-surface-container-highest/20"
					>
						<td class="px-4 py-3 text-on-surface-variant">{pi + 1}</td>
						<td class="px-4 py-3 text-on-surface">
							<div class="flex items-start gap-2">
								<span>{peer.ip}:{peer.port}</span>
								<button
									class="shrink-0 cursor-pointer rounded bg-surface-variant/50 px-2 py-0.5 text-xs font-medium text-on-surface-variant transition-colors hover:text-on-surface dark:hover:text-on-surface"
									onclick={() => copyText(`${peer.ip}:${peer.port}`, prefix + pi)}
								>
									{copiedStates[prefix + pi] ? 'Copied!' : 'Copy'}
								</button>
							</div>
						</td>
						<td class="max-w-[200px] px-4 py-3 break-all text-on-surface-variant">
							{peer.peerId
								? (function (id) {
										try {
											return decodeURIComponent(id);
										} catch (e) {
											return id.replace(/%/g, '');
										}
									})(peer.peerId)
								: 'Unknown'}
						</td>
						<td class="px-4 py-3 text-on-surface">
							{#if peer.bitfield}
								{@const totalBits = peer.bitfield.length * 4}
								{@const ones = peer.bitfield
									.split('')
									.reduce(
										(acc: number, char: string) =>
											acc + parseInt(char, 16).toString(2).split('1').length - 1,
										0
									)}
								{Math.round((ones / totalBits) * 100)}%
							{:else}
								0%
							{/if}
						</td>
						<td class="px-4 py-3 whitespace-nowrap text-on-surface">
							{parseInt(peer.downloadSpeed) > 0
								? (parseInt(peer.downloadSpeed) / 1024).toFixed(1) + ' KB/s'
								: '0 KB/s'}
						</td>
						<td class="px-4 py-3 whitespace-nowrap text-on-surface">
							{parseInt(peer.uploadSpeed) > 0
								? (parseInt(peer.uploadSpeed) / 1024).toFixed(1) + ' KB/s'
								: '0 KB/s'}
						</td>
						<td class="px-4 py-3 whitespace-nowrap text-on-surface-variant">
							{peer.amChoking === 'true' ? 'U' : ''}
							{peer.peerChoking === 'true' ? 'D' : ''}
						</td>
						{#if !onlySeeders}
							<td class="px-4 py-3 text-on-surface">{peer.seeder === 'true' ? '✓' : ''}</td>
						{/if}
					</tr>
				{/each}
			{:else}
				<tr>
					<td colspan={onlySeeders ? 7 : 8} class="px-4 py-8 text-center text-on-surface-variant"
						>No {onlySeeders ? 'seeders' : 'peers'} connected</td
					>
				</tr>
			{/if}
		</tbody>
	</table>
</div>
