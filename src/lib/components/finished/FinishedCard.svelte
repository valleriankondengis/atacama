<script lang="ts">
	let { filename, finalStatus, completionDate, size, url, id, filePath, dir } = $props<{
		filename: string;
		finalStatus: 'completed' | 'failed';
		completionDate: string;
		size: string;
		url: string;
		id: string;
		filePath: string;
		dir?: string;
	}>();

	import { appState } from '$lib/state/appState.svelte';
	import { invoke } from '@tauri-apps/api/core';
	import { removeDownloadResult } from '$lib/services/aria2';

	function handleOpenInfoCard() {
		appState.selectedTaskGid = id;
		appState.isInfoCardOpen = true;
	}

	async function handleDelete() {
		try {
			await removeDownloadResult(id);
		} catch (err) {
			console.error('Aria2 delete error (expected for plugin tasks):', err);
		}

		try {
			if (filePath) {
				await invoke('move_to_trash', { filePath });
			}
			// Clear task from active UI state
			appState.finishedTasks = appState.finishedTasks.filter((t) => t.id !== id);

			// Purge custom task record from local storage
			try {
				const stored = JSON.parse(localStorage.getItem('atacama_custom_finished_tasks') || '[]');
				const updatedStored = stored.filter((t: any) => t.id !== id);
				localStorage.setItem('atacama_custom_finished_tasks', JSON.stringify(updatedStored));
			} catch (e) {
				console.error('Failed to update custom tasks storage', e);
			}
		} catch (err) {
			console.error('Move to trash error:', err);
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
		if (url) {
			navigator.clipboard.writeText(url);
		}
	}
</script>

<div
	class="atacama-glass flex flex-col gap-4 rounded-xl border border-outline-variant/50 bg-surface-container-highest/40 p-4 transition-colors duration-200 ease-out hover:bg-surface-container-highest/60 sm:p-5"
>
	<div class="flex flex-wrap items-start justify-between gap-4 sm:flex-nowrap">
		<div class="flex min-w-0 flex-1 flex-col overflow-hidden pt-1">
			<h4 class="text-base font-semibold tracking-tight truncate text-on-surface">
				{filename}
			</h4>
			<div
				class="text-xs mt-2 flex flex-wrap items-center gap-x-5 gap-y-2 text-on-surface-variant"
			>
				<div class="flex items-center gap-1.5" title="Status">
					{#if finalStatus === 'completed'}
						<i class="fa-solid fa-check-circle"></i> <span>Completed</span>
					{:else}
						<i class="fa-solid fa-circle-xmark text-error"></i>
						<span class="text-error">Failed</span>
					{/if}
				</div>
				<div class="flex items-center gap-1.5" title="Total Size">
					<i class="fa-solid fa-hdd"></i> <span>{size}</span>
				</div>
				<div class="flex items-center gap-1.5" title="Completion Time">
					<i class="fa-solid fa-clock"></i> <span>{completionDate}</span>
				</div>
			</div>
		</div>

		<div class="flex shrink-0 flex-wrap items-center gap-1">
			<button
				onclick={handleOpenDirectory}
				class="state-layer atacama-icon-btn-morph flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-on-surface-variant outline-none"
				aria-label="Open Directory"
				title="Open Directory"
			>
				<i class="fa-solid fa-folder-open"></i>
			</button>
			<button
				onclick={handleCopyUrl}
				class="state-layer atacama-icon-btn-morph flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-on-surface-variant outline-none"
				aria-label="Copy URL"
				title="Copy URL"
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
				onclick={handleDelete}
				class="state-layer atacama-icon-btn-morph flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-error outline-none"
				aria-label="Delete File"
				title="Delete File and Task"
			>
				<i class="fa-solid fa-trash-can"></i>
			</button>
		</div>
	</div>
</div>
