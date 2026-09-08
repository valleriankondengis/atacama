<script lang="ts">
	import FinishedCard from '$lib/components/finished/FinishedCard.svelte';
	import { appState } from '$lib/state/appState.svelte';
	import { purgeDownloadResult } from '$lib/services/aria2';

	async function handleClearAll() {
		try {
			await purgeDownloadResult();
		} catch (err) {
			console.error('Clear all error:', err);
		}
	}
</script>

<svelte:head>
	<title>Finished</title>
</svelte:head>

<div class="flex h-full flex-col gap-6">
	<header class="flex min-h-[40px] shrink-0 flex-wrap items-center justify-between gap-4">
		<h1 class="text-2xl font-semibold tracking-tight text-on-surface">Finished downloads</h1>
		{#if appState.finishedTasks.length > 0}
			<button
				onclick={handleClearAll}
				class="state-layer atacama-shape-morph text-sm font-medium cursor-pointer bg-surface-container-high px-4 py-2 font-medium text-error transition-colors outline-none hover:bg-error-container hover:text-on-error-container"
				aria-label="Clear all finished tasks"
				title="Clear all finished tasks"
			>
				Clear all
			</button>
		{/if}
	</header>

	<div
		class="flex-1 [scrollbar-width:none] overflow-y-auto pb-4 [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
	>
		{#if appState.finishedTasks.length === 0}
			<div class="flex h-[60vh] items-center justify-center">
				<div class="flex w-full flex-col items-center justify-center gap-2 p-6 text-center sm:p-12">
					<h3 class="text-xl font-medium tracking-tight text-on-surface-variant">
						No finished downloads
					</h3>
					<p class="max-w-sm text-sm text-on-surface-variant">
						Your completed and failed downloads will appear here.
					</p>
				</div>
			</div>
		{:else}
			<div class="flex flex-col gap-4">
				{#each appState.finishedTasks as task (task.id)}
					<FinishedCard {...task} />
				{/each}
			</div>
		{/if}
	</div>
</div>
