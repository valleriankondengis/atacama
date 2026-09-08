<script lang="ts">
	let { task, sectorBlocks } = $props<any>();
</script>

<div class="flex flex-col gap-6">
	<!-- Realtime Disk Cache -->
	<div
		class="atacama-glass flex flex-col gap-2 rounded-xl border border-outline-variant/50 bg-surface-container-highest/40 p-6"
	>
		<div class="flex items-center justify-between">
			<span class="font-medium text-on-surface">Disk cache blocks</span>
		</div>
		<div
			class="mx-auto mt-4 grid w-full grid-cols-[repeat(32,minmax(0,1fr))] gap-[1px] opacity-90 md:grid-cols-[repeat(64,minmax(0,1fr))]"
		>
			{#each sectorBlocks as ratio, i}
				<div
					class="aspect-square w-full rounded-[1px] transition-all duration-300 {ratio === 0
						? 'bg-surface-variant/30'
						: 'bg-primary'}"
					style={ratio > 0 ? `opacity: ${0.2 + ratio * 0.8};` : ''}
				></div>
			{/each}
		</div>
		<p class="mt-2 text-center text-[11px] tracking-widest text-on-surface-variant">
			Realtime sector block allocation
		</p>
	</div>

	<div class="grid grid-cols-2 gap-4 sm:grid-cols-4">
		<div
			class="atacama-glass col-span-2 flex flex-col gap-2 rounded-xl border border-outline-variant/50 bg-surface-container-highest/40 p-5"
		>
			<div class="flex items-end justify-between">
				<div class="flex flex-col gap-0.5">
					<span class="text-[10px] font-semibold tracking-wider text-on-surface-variant sm:text-xs"
						>Progress</span
					>
					<span class="text-xl font-bold text-on-surface sm:text-2xl"
						>{task.progress !== undefined ? task.progress + '%' : '100%'}</span
					>
				</div>
				<div class="flex flex-col gap-0.5 text-right">
					<span class="text-[10px] font-semibold tracking-wider text-on-surface-variant sm:text-xs"
						>Size</span
					>
					<span class="text-sm font-bold text-on-surface"
						>{task.completedSize || '0 B'} / {task.size || '0 B'}</span
					>
				</div>
			</div>
			<div class="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-surface-variant">
				<div
					class="h-full bg-primary transition-all duration-300"
					style="width: {task.progress !== undefined ? task.progress : 100}%"
				></div>
			</div>
		</div>

		<div
			class="atacama-glass col-span-2 flex flex-col justify-center gap-3 rounded-xl border border-outline-variant/50 bg-surface-container-highest/40 p-4 sm:col-span-1"
		>
			<div class="flex items-center justify-between gap-2">
				<span
					class="truncate text-[10px] font-semibold tracking-wider text-on-surface-variant sm:text-xs"
					>Download</span
				>
				<span class="text-sm font-bold whitespace-nowrap text-primary"
					>{task.downloadSpeed || '0 KB/s'}</span
				>
			</div>
			<div class="flex items-center justify-between gap-2">
				<span
					class="truncate text-[10px] font-semibold tracking-wider text-on-surface-variant sm:text-xs"
					>Upload</span
				>
				<span class="text-sm font-bold whitespace-nowrap text-tertiary"
					>{task.uploadSpeed || '0 KB/s'}</span
				>
			</div>
		</div>

		<div
			class="atacama-glass col-span-2 flex flex-col justify-center gap-3 rounded-xl border border-outline-variant/50 bg-surface-container-highest/40 p-4 sm:col-span-1"
		>
			<div class="flex items-center justify-between gap-2">
				<span
					class="truncate text-[10px] font-semibold tracking-wider text-on-surface-variant sm:text-xs"
					>Connections</span
				>
				<span class="text-sm font-bold whitespace-nowrap text-on-surface"
					>{task.connections || '0'}</span
				>
			</div>
			<div class="flex items-center justify-between gap-2">
				<span
					class="truncate text-[10px] font-semibold tracking-wider text-on-surface-variant sm:text-xs"
					>{task.isTorrent ? 'Seeders' : 'ETA'}</span
				>
				<span class="text-sm font-bold whitespace-nowrap text-on-surface"
					>{task.isTorrent ? task.seeders || '0' : task.eta || '-'}</span
				>
			</div>
			{#if task.status === 'seeding'}
				<div class="mt-2 flex items-center justify-between border-t border-outline-variant/50 pt-2">
					<span class="text-[10px] font-semibold tracking-wider text-on-surface-variant sm:text-xs"
						>Share Ratio</span
					>
					<span class="font-mono text-sm font-bold text-tertiary">{task.shareRatio || '0.00'}</span>
				</div>
			{/if}
		</div>
	</div>
</div>
