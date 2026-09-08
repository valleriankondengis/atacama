<script lang="ts">
	import DownloadCard from '$lib/components/downloads/DownloadCard.svelte';
	import { appState } from '$lib/state/appState.svelte';
	import { pauseAll, unpauseAll, forceRemoveAll, purgeDownloadResult } from '$lib/services/aria2';

	// Aggregate active, waiting, and finished tasks for dashboard display
	let currentTasks = $derived([
		...appState.postProcessingTasks,
		...appState.activeTasks,
		...appState.waitingTasks
	]);

	async function handlePauseAll() {
		try {
			await pauseAll();
		} catch (err) {
			console.error(err);
		}
	}

	async function handleResumeAll() {
		try {
			await unpauseAll();
		} catch (err) {
			console.error(err);
		}
	}

	async function handleStopAll() {
		try {
			if (currentTasks.length > 0) {
				await forceRemoveAll(currentTasks);
			}
		} catch (err) {
			console.error(err);
		}
	}

	async function handleClearAll() {
		try {
			await purgeDownloadResult();
		} catch (err) {
			console.error(err);
		}
	}
</script>

<svelte:head>
	<title>Downloads</title>
</svelte:head>

<div class="flex h-full flex-col gap-6">
	<header class="flex min-h-[40px] shrink-0 flex-wrap items-center justify-between gap-4">
		<h1
			class="text-2xl font-semibold tracking-tight text-on-surface transition-colors duration-300"
		>
			Downloads
		</h1>
		<div class="flex flex-wrap items-center gap-2">
			{#if currentTasks.length > 0}
				<button
					onclick={handleResumeAll}
					class="state-layer atacama-shape-morph text-sm font-medium cursor-pointer bg-surface-container-high px-4 py-2 font-medium text-on-surface transition-colors outline-none hover:bg-surface-container-highest"
					title="Resume all"
				>
					Resume all
				</button>
				<button
					onclick={handlePauseAll}
					class="state-layer atacama-shape-morph text-sm font-medium cursor-pointer bg-surface-container-high px-4 py-2 font-medium text-on-surface transition-colors outline-none hover:bg-surface-container-highest"
					title="Pause all"
				>
					Pause all
				</button>
				<button
					onclick={handleStopAll}
					class="state-layer atacama-shape-morph text-sm font-medium cursor-pointer bg-surface-container-high px-4 py-2 font-medium text-error transition-colors outline-none hover:bg-error-container hover:text-on-error-container"
					title="Stop all"
				>
					Stop all
				</button>
			{/if}
		</div>
	</header>

	<div
		class="flex-1 [scrollbar-width:none] overflow-y-auto pb-4 [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
	>
		{#if currentTasks.length === 0}
			<div class="flex h-[60vh] items-center justify-center">
				<div class="flex w-full flex-col items-center justify-center gap-2 p-6 text-center sm:p-12">
					<h3 class="text-xl font-medium tracking-tight text-on-surface-variant">
						No active tasks
					</h3>
					<p class="max-w-sm text-sm text-on-surface-variant">
						Click the + button in the sidebar to add a new download task.
					</p>
				</div>
			</div>
		{:else}
			<div class="flex flex-col gap-4">
				{#each currentTasks as task (task.gid)}
					<DownloadCard {...task} />
				{/each}
			</div>
		{/if}
	</div>
</div>
