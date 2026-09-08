<script lang="ts">
	// Redefine action locally
	function indeterminate(node: HTMLInputElement, value: boolean) {
		node.indeterminate = value;
		return {
			update(newValue: boolean) {
				node.indeterminate = newValue;
			}
		};
	}

	let {
		node,
		depth,
		selectedFileIndices = $bindable(),
		getFolderSelectionState,
		toggleFolderOpen,
		toggleFolder,
		toggleFile,
		formatBytes
	} = $props<any>();

	import TorrentTreeNode from './TorrentTreeNode.svelte';
</script>

{#if node.type === 'folder'}
	{@const folderState = getFolderSelectionState(node)}
	<div class="flex flex-col">
		<div
			role="button"
			tabindex="0"
			class="group flex cursor-pointer items-center gap-2 rounded-xl p-1.5 transition-colors select-none hover:bg-surface-container-high focus-visible:ring-2 focus-visible:ring-on-surface focus-visible:outline-none"
			style="padding-left: {depth * 1.5 + 0.5}rem;"
			onclick={() => toggleFolderOpen(node)}
			onkeydown={(e) => {
				if (e.key === 'Enter' || e.key === ' ') {
					e.preventDefault();
					toggleFolderOpen(node);
				}
			}}
		>
			<button
				type="button"
				onclick={(e) => {
					e.stopPropagation();
					toggleFolderOpen(node);
				}}
				class="state-layer atacama-icon-btn-morph flex h-6 w-6 cursor-pointer items-center justify-center rounded-sm text-on-surface-variant outline-none hover:bg-surface-container-highest hover:text-on-surface"
				aria-label={node.isOpen ? 'Collapse Folder' : 'Expand Folder'}
				title={node.isOpen ? 'Collapse Folder' : 'Expand Folder'}
			>
				<span class="text-[10px] font-bold">{node.isOpen ? '▼' : '▶'}</span>
			</button>

			<input
				type="checkbox"
				class="h-4 w-4 cursor-pointer rounded border-outline bg-surface-container-high text-primary ring-offset-surface focus:ring-primary"
				checked={folderState === true}
				use:indeterminate={folderState === 'indeterminate'}
				onclick={(e) => {
					e.stopPropagation();
					toggleFolder(node);
				}}
			/>

			<div class="flex flex-1 items-center gap-2.5">
				<span class="text-sm font-semibold text-on-surface">{node.name}</span>
			</div>
		</div>

		{#if node.isOpen}
			<div class="ml-[1.125rem] flex flex-col border-l border-outline-variant">
				{#each Object.values(node.children) as child}
					<TorrentTreeNode
						node={child}
						depth={depth + 1}
						bind:selectedFileIndices
						{getFolderSelectionState}
						{toggleFolderOpen}
						{toggleFolder}
						{toggleFile}
						{formatBytes}
					/>
				{/each}
			</div>
		{/if}
	</div>
{:else}
	<div
		role="button"
		tabindex="0"
		class="group flex cursor-pointer items-center gap-2 rounded-xl p-1.5 transition-colors select-none hover:bg-surface-200/80 focus-visible:ring-2 focus-visible:ring-surface-900 focus-visible:outline-none dark:hover:bg-surface-800/80 dark:focus-visible:ring-surface-100"
		style="padding-left: {depth * 1.5 + 2.5}rem;"
		onclick={() => toggleFile(node.index)}
		onkeydown={(e) => {
			if (e.key === 'Enter' || e.key === ' ') {
				e.preventDefault();
				toggleFile(node.index);
			}
		}}
	>
		<input
			type="checkbox"
			class="h-4 w-4 cursor-pointer rounded border-outline bg-surface-container-high text-primary ring-offset-surface focus:ring-primary"
			checked={selectedFileIndices.includes(node.index)}
			onclick={(e) => {
				e.stopPropagation();
				toggleFile(node.index);
			}}
		/>

		<span class="ml-1 flex-1 truncate text-sm text-on-surface">{node.name}</span>
		<span
			class="shrink-0 text-[11px] font-medium text-on-surface-variant transition-colors group-hover:text-on-surface"
			>{formatBytes(parseInt(node.length))}</span
		>
	</div>
{/if}
