<script lang="ts">
	import { appState } from '$lib/state/appState.svelte';
	import { changeOption, resumeTask, cancelTask, pauseTask } from '$lib/services/aria2';
	import TorrentTreeNode from './TorrentTreeNode.svelte';
	import TorrentInfo from './TorrentInfo.svelte';

	interface FileNode {
		type: 'file';
		name: string;
		index: string;
		length: string;
	}

	interface FolderNode {
		type: 'folder';
		name: string;
		children: Record<string, TreeNode>;
		isOpen: boolean;
	}

	type TreeNode = FileNode | FolderNode;

	let selectedFileIndices: string[] = $state([]);
	let isSubmitting = $state(false);
	let treeRoot: FolderNode = $state({ type: 'folder', name: 'root', children: {}, isOpen: true });

	function buildTree(files: any[], dir: string) {
		const root: FolderNode = { type: 'folder', name: 'root', children: {}, isOpen: true };
		for (const file of files) {
			let relativePath = file.path || '';

			// Standardize path separators
			relativePath = relativePath.replace(/\\/g, '/');
			let normalizedDir = dir ? dir.replace(/\\/g, '/') : '';

			// Enforce trailing slash for prefix validation
			if (normalizedDir && !normalizedDir.endsWith('/')) {
				normalizedDir += '/';
			}

			if (normalizedDir && relativePath.startsWith(normalizedDir)) {
				relativePath = relativePath.slice(normalizedDir.length);
			}

			// Sanitize leading slashes
			relativePath = relativePath.replace(/^\/+/, '');

			// Implement fallback handling for orphaned metadata files
			if (!relativePath) {
				relativePath = `Unknown File (${file.index})`;
			}

			const parts = relativePath.split('/');
			let current = root;
			for (let i = 0; i < parts.length - 1; i++) {
				const part = parts[i];
				if (!current.children[part]) {
					current.children[part] = { type: 'folder', name: part, children: {}, isOpen: true };
				}
				current = current.children[part] as FolderNode;
			}

			const fileName = parts[parts.length - 1];
			current.children[fileName] = {
				type: 'file',
				name: fileName,
				index: file.index,
				length: file.length
			};
		}
		return root;
	}

	$effect(() => {
		if (appState.isTorrentModalOpen && appState.torrentModalData) {
			// Construct hierarchical directory tree
			treeRoot = buildTree(appState.torrentModalData.files, appState.torrentModalData.dir);
			// Initialize default selection state
			selectedFileIndices = appState.torrentModalData.files.map((f: any) => f.index);
		}
	});

	// Action delegated to TorrentTreeNode

	function getAllIndices(node: FolderNode): string[] {
		let indices: string[] = [];
		for (const child of Object.values(node.children)) {
			if (child.type === 'file') {
				indices.push(child.index);
			} else {
				indices.push(...getAllIndices(child));
			}
		}
		return indices;
	}

	function getFolderSelectionState(node: FolderNode): boolean | 'indeterminate' {
		const allIndices = getAllIndices(node);
		if (allIndices.length === 0) return false;

		let selectedCount = 0;
		for (const index of allIndices) {
			if (selectedFileIndices.includes(index)) {
				selectedCount++;
			}
		}

		if (selectedCount === 0) return false;
		if (selectedCount === allIndices.length) return true;
		return 'indeterminate';
	}

	function toggleFile(index: string) {
		if (selectedFileIndices.includes(index)) {
			selectedFileIndices = selectedFileIndices.filter((i) => i !== index);
		} else {
			selectedFileIndices = [...selectedFileIndices, index];
		}
	}

	function toggleFolder(node: FolderNode) {
		const state = getFolderSelectionState(node);
		const allIndices = getAllIndices(node);

		if (state === true || state === 'indeterminate') {
			selectedFileIndices = selectedFileIndices.filter((i) => !allIndices.includes(i));
		} else {
			const newSelections = new Set(selectedFileIndices);
			for (const index of allIndices) {
				newSelections.add(index);
			}
			selectedFileIndices = Array.from(newSelections);
		}
	}

	function toggleFolderOpen(node: FolderNode) {
		node.isOpen = !node.isOpen;
	}

	function selectAll() {
		if (appState.torrentModalData) {
			selectedFileIndices = appState.torrentModalData.files.map((f: any) => f.index);
		}
	}

	function deselectAll() {
		selectedFileIndices = [];
	}

	async function handleDownload() {
		if (!appState.torrentModalData) return;

		isSubmitting = true;
		try {
			const gid = appState.torrentModalData.gid;
			if (selectedFileIndices.length > 0) {
				try {
					await changeOption(gid, {
						'select-file': selectedFileIndices.join(',')
					});
				} catch (e) {
					// Suspend active task prior to modification
					await pauseTask(gid);
					await new Promise((resolve) => setTimeout(resolve, 300)); // Delay execution pending task suspension
					await changeOption(gid, {
						'select-file': selectedFileIndices.join(',')
					});
				}
			}
			try {
				await resumeTask(gid);
			} catch (e) {
				// Bypass if task is already running
			}

			appState.isTorrentModalOpen = false;
			appState.torrentModalData = null;
		} catch (error) {
			console.error(error);
			alert('Failed to start download.');
		} finally {
			isSubmitting = false;
		}
	}

	async function handleCancel() {
		if (!appState.torrentModalData) return;
		try {
			await cancelTask(appState.torrentModalData.gid);
		} catch (error) {
			console.error('Cancel error:', error);
		}
		appState.isTorrentModalOpen = false;
		appState.torrentModalData = null;
	}

	function formatBytes(bytes: number, decimals = 2) {
		if (bytes === 0) return '0 B';
		const k = 1024;
		const dm = decimals < 0 ? 0 : decimals;
		const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
		const i = Math.floor(Math.log(bytes) / Math.log(k));
		return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
	}
</script>

{#if appState.isTorrentModalOpen && appState.torrentModalData}
	<div
		class="fixed inset-0 z-[60] flex items-center justify-center bg-transparent p-4 backdrop-blur-sm transition-opacity"
	>
		<div
			class="atacama-glass flex max-h-[85vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl bg-surface-container-high/90 shadow-elevation-3 transition-all duration-300 ease-emphasized"
		>
			<div class="flex shrink-0 items-center justify-between p-6 pb-4">
				<div>
					<h2 class="text-xl font-semibold tracking-tight text-on-surface">Select Files</h2>
					<p class="text-sm mt-4 text-on-surface-variant">
						Choose the specific files or folders you want to download.
					</p>

					<TorrentInfo bittorrent={appState.torrentModalData.bittorrent} />
				</div>

				<div class="flex gap-2">
					<button
						onclick={selectAll}
						class="state-layer atacama-shape-morph text-xs font-medium cursor-pointer rounded-full px-4 py-2 text-on-surface-variant outline-none hover:bg-surface-container-highest"
						>Select all</button
					>
					<button
						onclick={deselectAll}
						class="state-layer atacama-shape-morph text-xs font-medium cursor-pointer rounded-full px-4 py-2 text-on-surface-variant outline-none hover:bg-surface-container-highest"
						>Deselect all</button
					>
				</div>
			</div>

			<div class="min-h-0 flex-1 overflow-y-auto p-4">
				<div class="flex flex-col gap-0.5">
					{#each Object.values(treeRoot.children) as child}
						<TorrentTreeNode
							node={child}
							depth={0}
							bind:selectedFileIndices
							{getFolderSelectionState}
							{toggleFolderOpen}
							{toggleFolder}
							{toggleFile}
							{formatBytes}
						/>
					{/each}
				</div>
			</div>

			<div class="flex shrink-0 items-center justify-between p-6 pt-4">
				<div class="text-xs text-on-surface-variant">
					<span class="font-semibold text-on-surface">{selectedFileIndices.length}</span> files selected
				</div>
				<div class="flex gap-2">
					<button
						type="button"
						onclick={handleCancel}
						class="state-layer atacama-shape-morph text-sm font-medium cursor-pointer rounded-full px-6 py-2.5 text-primary outline-none"
						disabled={isSubmitting}
					>
						Cancel
					</button>
					<button
						type="button"
						onclick={handleDownload}
						class="state-layer atacama-shape-morph text-sm font-medium flex cursor-pointer items-center justify-center rounded-full bg-primary px-6 py-2.5 text-on-primary outline-none disabled:opacity-50"
						disabled={isSubmitting || selectedFileIndices.length === 0}
					>
						{#if isSubmitting}
							<div
								class="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-primary"
							></div>
							Starting...
						{:else}
							Download
						{/if}
					</button>
				</div>
			</div>
		</div>
	</div>
{/if}
