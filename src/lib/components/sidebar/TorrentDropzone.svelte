<script lang="ts">
	let {
		attachedTorrentName = $bindable(),
		attachedTorrentBase64 = $bindable(),
		fileInput = $bindable(),
		handleFileSelect
	} = $props<any>();
</script>

<div
	class="flex h-full min-h-[200px] flex-col items-center justify-center rounded-2xl border-2 border-dashed border-outline-variant bg-surface-container-low p-8 text-center backdrop-blur-sm transition-colors hover:border-primary"
>
	{#if attachedTorrentName}
		<i class="fa-solid fa-file-circle-check mb-3 text-4xl text-primary"></i>
		<p class="text-primary-600 dark:text-primary-400 mb-1 px-4 text-sm font-semibold break-all">
			{attachedTorrentName}
		</p>
		<p class="text-xs text-on-surface-variant">
			Torrent attached.
			<button
				type="button"
				class="ml-1 cursor-pointer font-semibold text-error underline hover:text-error/80"
				onclick={(e) => {
					e.preventDefault();
					attachedTorrentBase64 = '';
					attachedTorrentName = '';
				}}>remove</button
			>
		</p>
	{:else}
		<i class="fa-solid fa-file-arrow-up mb-3 text-3xl text-on-surface-variant"></i>
		<p class="text-sm leading-relaxed text-on-surface-variant">
			Drag and drop a .torrent file here<br />or
			<button
				type="button"
				class="hover:text-primary-600 dark:text-primary-400 cursor-pointer font-semibold text-primary underline transition-colors"
				onclick={() => fileInput?.click()}>browse files</button
			>
		</p>
	{/if}
	<input
		type="file"
		accept=".torrent"
		class="hidden"
		bind:this={fileInput}
		onchange={handleFileSelect}
	/>
</div>
