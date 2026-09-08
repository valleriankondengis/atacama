<script lang="ts">
	import { pauseTask, resumeTask, forceRemove, cancelAndDeleteTask } from '$lib/services/aria2';
	import { invoke } from '@tauri-apps/api/core';
	import { appState } from '$lib/state/appState.svelte';

	let {
		gid,
		filename,
		progress,
		downloadSpeed,
		uploadSpeed,
		size,
		remainingSize,
		completedSize,
		eta,
		sourceUrl,
		status,
		shareRatio,
		filePath,
		connections,
		seeders,
		isTorrent,
		dir
	} = $props<{
		gid: string;
		filename: string;
		progress: number;
		downloadSpeed: string;
		uploadSpeed: string;
		size: string;
		remainingSize: string;
		completedSize: string;
		eta: string;
		sourceUrl: string;
		status: 'downloading' | 'paused' | 'error' | 'seeding';
		shareRatio?: string;
		filePath: string;
		connections: string;
		seeders: string;
		isTorrent: boolean;
		dir: string;
	}>();

	async function toggleStatus() {
		try {
			if (status === 'downloading' || status === 'seeding') {
				await pauseTask(gid);
			} else {
				await resumeTask(gid);
			}
		} catch (err) {
			console.error('Action error:', err);
		}
	}

	async function handleStop() {
		try {
			if (appState.postProcessingTasks.some((t) => t.gid === gid)) {
				return;
			}
			if (!isTorrent && status !== 'seeding') {
				await forceRemove(gid, 'error');
				if (filePath) {
					await invoke('move_to_trash', { filePath });
				}
			} else {
				await forceRemove(gid, 'completed');
			}
		} catch (err) {
			console.error('Stop error:', err);
		}
	}

	async function handleCancel() {
		try {
			if (appState.postProcessingTasks.some((t) => t.gid === gid)) {
				appState.postProcessingTasks = appState.postProcessingTasks.filter((t) => t.gid !== gid);
				return;
			}
			await cancelAndDeleteTask(gid, filePath, isTorrent, dir);
		} catch (err) {
			console.error('Cancel error:', err);
		}
	}

	async function handleOpenDirectory() {
		try {
			await invoke('open_file_directory', {
				filePath: filePath || '',
				fallbackDir: dir || ''
			});
		} catch (err) {
			console.error('Open directory error:', err);
		}
	}

	function handleCopyUrl() {
		navigator.clipboard.writeText(sourceUrl);
	}

	function handleOpenInfoCard() {
		appState.selectedTaskGid = gid;
		appState.isInfoCardOpen = true;
	}
</script>

<div
	class="atacama-glass flex flex-col gap-3 rounded-xl border border-outline-variant/50 bg-surface-container-highest/40 p-4 transition-colors duration-200 ease-out hover:bg-surface-container-highest/60 sm:p-5"
>
	<div class="flex flex-wrap items-start justify-between gap-4 sm:flex-nowrap">
		<div class="flex min-w-0 flex-1 flex-col overflow-hidden pt-1">
			<h4 class="text-base font-semibold tracking-tight truncate text-on-surface">
				{#if isTorrent}
					<i class="fa-solid fa-magnet mr-1.5 text-on-surface-variant" title="Torrent Task"></i>
				{/if}
				{filename}
			</h4>
			{#if filename.startsWith('[METADATA]')}
				<div class="text-[10px] font-medium mt-1 tracking-widest text-primary">Fetching metadata...</div>
			{:else if status === 'seeding'}
				<div class="text-[10px] font-medium mt-1 tracking-widest text-primary">Seeding</div>
			{/if}
		</div>

		<!-- Action Buttons (Standard IconButton) -->
		<div class="flex shrink-0 flex-wrap items-center gap-1">
			<button
				onclick={toggleStatus}
				class="state-layer atacama-icon-btn-morph flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-on-surface-variant outline-none"
				aria-label={status === 'downloading' || status === 'seeding' ? 'Pause' : 'Resume'}
				title={status === 'downloading' || status === 'seeding' ? 'Pause' : 'Resume'}
			>
				<i
					class="fa-solid {status === 'downloading' || status === 'seeding'
						? 'fa-pause'
						: 'fa-play'}"
				></i>
			</button>
			<button
				onclick={handleStop}
				class="state-layer atacama-icon-btn-morph flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-on-surface-variant outline-none"
				aria-label="Stop Task"
				title="Stop Task"
			>
				<i class="fa-solid fa-stop"></i>
			</button>
			<button
				onclick={handleCopyUrl}
				class="state-layer atacama-icon-btn-morph flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-on-surface-variant outline-none"
				aria-label="Copy Source URL"
				title="Copy Source URL"
			>
				<i class="fa-solid fa-link"></i>
			</button>
			<button
				onclick={handleOpenInfoCard}
				class="state-layer atacama-icon-btn-morph flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-on-surface-variant outline-none"
				aria-label="Task Information"
				title="Task Information"
			>
				<i class="fa-solid fa-circle-info"></i>
			</button>
			<button
				onclick={handleOpenDirectory}
				class="state-layer atacama-icon-btn-morph flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-on-surface-variant outline-none"
				aria-label="Open Storage Directory"
				title="Open Storage Directory"
			>
				<i class="fa-regular fa-folder-open"></i>
			</button>
			<button
				onclick={handleCancel}
				class="state-layer atacama-icon-btn-morph flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-error outline-none"
				aria-label="Cancel Task"
				title="Cancel Task"
			>
				<i class="fa-solid fa-xmark"></i>
			</button>
		</div>
	</div>

	<!-- Progress Bar -->
	<div class="mt-1 flex items-center gap-4">
		<div class="atacama-linear-progress flex-1 {status === 'paused' ? 'paused' : ''}">
			<div class="track" style="width: {progress}%"></div>
		</div>
		<span
			class="text-xs font-medium w-10 text-right {status === 'seeding'
				? 'text-primary'
				: 'text-on-surface'}">{progress}%</span
		>
	</div>

	<!-- Bottom Stats -->
	<div
		class="text-xs mt-2 flex flex-wrap items-center gap-x-5 gap-y-2 text-on-surface-variant"
	>
		<div class="flex items-center gap-1.5" title="Total Size">
			<i class="fa-solid fa-hdd"></i> <span>{size}</span>
		</div>
		<div class="flex items-center gap-1.5" title="Completed Size">
			<i class="fa-solid fa-check-circle"></i> <span>{completedSize}</span>
		</div>
		<div class="flex items-center gap-1.5" title="Remaining Size">
			<i class="fa-solid fa-box-open"></i> <span>{remainingSize}</span>
		</div>

		{#if status === 'seeding'}
			<div class="flex items-center gap-1.5" title="Share Ratio">
				<i class="fa-solid fa-arrows-up-to-line text-primary"></i>
				<span class="font-mono text-primary">Ratio {shareRatio || '0.00'}</span>
			</div>
		{:else}
			<div class="flex items-center gap-1.5" title="Estimated Time">
				<i class="fa-solid fa-clock"></i> <span>{eta}</span>
			</div>
		{/if}

		<div class="hidden h-3 w-px bg-outline-variant sm:block"></div>

		{#if status !== 'seeding'}
			<div class="flex items-center gap-1.5 text-on-surface-variant" title="Download Speed">
				<i class="fa-solid fa-arrow-down"></i> <span class="font-medium">{downloadSpeed}</span>
			</div>
		{/if}
		<div class="flex items-center gap-1.5 text-on-surface-variant" title="Upload Speed">
			<i class="fa-solid fa-arrow-up"></i> <span class="font-medium">{uploadSpeed}</span>
		</div>

		<div class="flex items-center gap-1.5" title="Active Connections">
			<i class="fa-solid fa-network-wired"></i> <span>{connections}</span>
		</div>

		{#if isTorrent}
			<div class="flex items-center gap-1.5 text-on-surface-variant" title="Seeders Connected">
				<i class="fa-solid fa-seedling"></i> <span class="font-medium">{seeders}</span>
			</div>
		{/if}
	</div>
</div>
