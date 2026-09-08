<script lang="ts">
	let {
		task,
		peers,
		normalizePath,
		copyText,
		copiedStates,
		copyUrl,
		copyPath,
		copiedUrl,
		copiedPath
	} = $props<any>();
</script>

<div class="flex flex-col gap-4 text-sm">
	<div
		class="flex justify-between gap-4 rounded-2xl border border-outline-variant/50 bg-surface-container-highest/40 p-4 backdrop-blur-sm"
	>
		<span class="shrink-0 font-medium text-on-surface-variant">GID:</span>
		<span class="text-right font-mono break-all text-on-surface">{task.gid || task.id}</span>
	</div>
	<div
		class="flex justify-between gap-4 rounded-2xl border border-outline-variant/50 bg-surface-container-highest/40 p-4 backdrop-blur-sm"
	>
		<span class="shrink-0 font-medium text-on-surface-variant">Task name:</span>
		<span class="text-right font-medium break-all text-on-surface">{task.filename}</span>
	</div>
	<div
		class="flex flex-col gap-2 rounded-2xl border border-outline-variant/50 bg-surface-container-highest/40 p-4 backdrop-blur-sm"
	>
		<div class="flex items-center justify-between gap-4">
			<span class="shrink-0 font-medium text-on-surface-variant">Source URL:</span>
			<button
				class="cursor-pointer rounded bg-surface-variant/50 px-2 py-0.5 text-xs font-medium text-on-surface-variant transition-colors hover:text-on-surface dark:hover:text-on-surface"
				onclick={() => copyUrl(task.sourceUrl || task.url || '')}
			>
				{copiedUrl ? 'Copied!' : 'Copy'}
			</button>
		</div>
		<span class="break-all text-on-surface">{task.sourceUrl || task.url || 'Unknown'}</span>
	</div>
	<div
		class="flex flex-col gap-2 rounded-2xl border border-outline-variant/50 bg-surface-container-highest/40 p-4 backdrop-blur-sm"
	>
		<div class="flex items-center justify-between gap-4">
			<span class="shrink-0 font-medium text-on-surface-variant">Save to:</span>
			<button
				class="cursor-pointer rounded bg-surface-variant/50 px-2 py-0.5 text-xs font-medium text-on-surface-variant transition-colors hover:text-on-surface dark:hover:text-on-surface"
				onclick={() => copyPath(task.filePath || task.dir)}
			>
				{copiedPath ? 'Copied!' : 'Copy'}
			</button>
		</div>
		<span class="break-all text-on-surface">{normalizePath(task.filePath || task.dir)}</span>
	</div>
	<div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
		<div
			class="flex justify-between gap-4 rounded-2xl border border-outline-variant/50 bg-surface-container-highest/40 p-4 backdrop-blur-sm"
		>
			<span class="shrink-0 font-medium text-on-surface-variant">Status:</span>
			<span class="text-right text-on-surface capitalize">{task.status || task.finalStatus}</span>
		</div>
		<div
			class="flex justify-between gap-4 rounded-2xl border border-outline-variant/50 bg-surface-container-highest/40 p-4 backdrop-blur-sm"
		>
			<span class="shrink-0 font-medium text-on-surface-variant">Type:</span>
			<span class="text-right text-on-surface capitalize">{task.isTorrent ? 'Torrent' : 'URL'}</span
			>
		</div>
	</div>
	<div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
		<div
			class="flex justify-between gap-4 rounded-2xl border border-outline-variant/50 bg-surface-container-highest/40 p-4 backdrop-blur-sm"
		>
			<span class="shrink-0 font-medium text-on-surface-variant">Added at:</span>
			<span class="text-right text-on-surface">{task.creationDate || 'Unknown'}</span>
		</div>
		{#if task.completionDate}
			<div
				class="flex justify-between gap-4 rounded-2xl border border-outline-variant/50 bg-surface-container-highest/40 p-4 backdrop-blur-sm"
			>
				<span class="shrink-0 font-medium text-on-surface-variant">Completed At:</span>
				<span class="text-right text-on-surface">{task.completionDate}</span>
			</div>
		{/if}
	</div>
	{#if task.isTorrent}
		{@const amChokingCount = peers.filter((p: any) => p.amChoking === 'true').length}
		{@const peerChokingCount = peers.filter((p: any) => p.peerChoking === 'true').length}
		<div class="mt-2 flex flex-col gap-4">
			<div class="flex items-center gap-4">
				<div class="h-[1px] flex-1 bg-surface-variant/50"></div>
				<span class="text-xs font-semibold tracking-wider text-primary">Torrent</span>
				<div class="h-[1px] flex-1 bg-surface-variant/50"></div>
			</div>
			<div
				class="flex flex-col gap-2 rounded-2xl border border-outline-variant/50 bg-surface-container-highest/40 p-4 backdrop-blur-sm"
			>
				<div class="flex items-center justify-between gap-4">
					<span class="shrink-0 font-medium text-on-surface-variant">Hash:</span>
					<button
						class="cursor-pointer rounded bg-surface-variant/50 px-2 py-0.5 text-xs font-medium text-on-surface-variant transition-colors hover:text-on-surface dark:hover:text-on-surface"
						onclick={() => copyText(task.infoHash || '', 'hash')}
					>
						{copiedStates['hash'] ? 'Copied!' : 'Copy'}
					</button>
				</div>
				<span class="font-mono text-xs break-all text-on-surface">{task.infoHash || 'Unknown'}</span
				>
			</div>
			<div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
				<div
					class="flex justify-between gap-4 rounded-2xl border border-outline-variant/50 bg-surface-container-highest/40 p-4 backdrop-blur-sm"
				>
					<span class="shrink-0 font-medium text-on-surface-variant">Piece size:</span>
					<span class="text-right text-on-surface"
						>{task.pieceLength
							? task.pieceLength >= 1048576
								? (task.pieceLength / 1048576).toFixed(2) + ' MB'
								: (task.pieceLength / 1024).toFixed(2) + ' KB'
							: 'Unknown'}</span
					>
				</div>
				<div
					class="flex justify-between gap-4 rounded-2xl border border-outline-variant/50 bg-surface-container-highest/40 p-4 backdrop-blur-sm"
				>
					<span class="shrink-0 font-medium text-on-surface-variant">Pieces:</span>
					<span class="text-right text-on-surface">{task.numPieces || 0}</span>
				</div>
				<div
					class="flex justify-between gap-4 rounded-2xl border border-outline-variant/50 bg-surface-container-highest/40 p-4 backdrop-blur-sm"
					title="Am Choking (Upload) / Peer Choking (Download)"
				>
					<span class="shrink-0 font-medium text-on-surface-variant">Choking:</span>
					<span class="text-right text-on-surface">{amChokingCount} U / {peerChokingCount} D</span>
				</div>
			</div>
			{#if task.comment || (task.bittorrent && (task.bittorrent.comment || (task.bittorrent.info && task.bittorrent.info.comment)))}
				<div
					class="flex flex-col gap-2 rounded-2xl border border-outline-variant/50 bg-surface-container-highest/40 p-4 backdrop-blur-sm"
				>
					<span class="shrink-0 font-medium text-on-surface-variant">Comment:</span>
					<span class="text-sm break-words text-on-surface italic"
						>{task.comment ||
							(task.bittorrent &&
								(task.bittorrent.comment ||
									(task.bittorrent.info && task.bittorrent.info.comment)))}</span
					>
				</div>
			{/if}
		</div>
	{/if}
</div>
