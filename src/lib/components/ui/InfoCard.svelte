<script lang="ts">
	import { appState } from '$lib/state/appState.svelte';
	import {
		getOption,
		getGlobalOption,
		changeOption,
		importSessionCookie,
		getPeers
	} from '$lib/services/aria2';
	import { onDestroy } from 'svelte';
	import { open } from '@tauri-apps/plugin-dialog';

	// Import tabs
	import GeneralTab from './infocard/tabs/GeneralTab.svelte';
	import ActivityTab from './infocard/tabs/ActivityTab.svelte';
	import OptionsTab from './infocard/tabs/OptionsTab.svelte';
	import SourcesTab from './infocard/tabs/SourcesTab.svelte';
	import PeersTab from './infocard/tabs/PeersTab.svelte';
	import TrackersTab from './infocard/tabs/TrackersTab.svelte';

	let task = $derived(
		appState.activeTasks.find((t) => t.gid === appState.selectedTaskGid) ||
			appState.waitingTasks.find((t) => t.gid === appState.selectedTaskGid) ||
			appState.finishedTasks.find((t) => t.id === appState.selectedTaskGid)
	);

	let activeTab = $state<
		'general' | 'activity' | 'options' | 'sources' | 'peers' | 'seeders' | 'trackers'
	>('general');
	let taskOptions = $state<Record<string, string>>({});

	let isEditable = $derived(
		task && ['downloading', 'waiting', 'paused', 'seeding'].includes(task.status)
	);
	let isSavingOptions = $state(false);
	let editableOptions = $state<Record<string, string>>({});

	$effect(() => {
		if (appState.isInfoCardOpen && activeTab === 'options') {
			editableOptions = { ...taskOptions };
		}
	});

	let peers = $state<any[]>([]);

	$effect(() => {
		let peersInterval: any;
		if (
			appState.isInfoCardOpen &&
			(activeTab === 'peers' || activeTab === 'seeders' || activeTab === 'general') &&
			task &&
			task.isTorrent
		) {
			const fetchPeers = async () => {
				if (!task) return;
				try {
					peers = await getPeers(task.gid);
				} catch (e) {
					// Suppress errors for defunct or completed tasks
				}
			};
			fetchPeers();
			peersInterval = setInterval(fetchPeers, 1000);
		} else {
			peers = [];
		}
		return () => {
			if (peersInterval) clearInterval(peersInterval);
		};
	});

	// Compute sector map visualization from task bitfield
	let sectorBlocks = $derived.by(() => {
		const TOTAL_BLOCKS = 256;
		const blocks = new Array(TOTAL_BLOCKS).fill(0); // Initialize normalized ratio array
		if (!task) return blocks;

		if (task.status === 'completed' || task.progress === 100) {
			return new Array(TOTAL_BLOCKS).fill(1);
		}

		if (task.bitfield && task.numPieces > 0) {
			const bits: boolean[] = [];
			for (let i = 0; i < task.bitfield.length; i++) {
				const val = parseInt(task.bitfield[i], 16);
				bits.push(!!(val & 8), !!(val & 4), !!(val & 2), !!(val & 1));
			}

			for (let i = 0; i < TOTAL_BLOCKS; i++) {
				const startPiece = Math.floor((i / TOTAL_BLOCKS) * task.numPieces);
				const endPiece = Math.floor(((i + 1) / TOTAL_BLOCKS) * task.numPieces);
				let filledPieces = 0;
				let totalInBlock = endPiece - startPiece;
				if (totalInBlock === 0) totalInBlock = 1;

				for (let p = startPiece; p < endPiece && p < task.numPieces; p++) {
					if (bits[p]) filledPieces++;
				}

				blocks[i] = filledPieces / totalInBlock;
			}
		} else {
			// Revert to global progress calculation
			const progressRatio = (task.progress || 0) / 100;
			for (let i = 0; i < TOTAL_BLOCKS; i++) {
				const blockRatio = (i + 0.5) / TOTAL_BLOCKS;
				blocks[i] = blockRatio <= progressRatio ? 1 : 0;
			}
		}

		return blocks;
	});

	$effect(() => {
		if (appState.isInfoCardOpen && appState.selectedTaskGid) {
			Promise.all([
				getGlobalOption().catch(() => ({})),
				getOption(appState.selectedTaskGid).catch(() => ({}))
			]).then(([globalOpts, localOpts]) => {
				taskOptions = { ...globalOpts, ...localOpts };
			});
		} else {
			taskOptions = {};
			activeTab = 'general';
		}
	});

	function close() {
		appState.isInfoCardOpen = false;
		appState.selectedTaskGid = null;
	}

	// Normalize file paths for cross-platform compatibility
	function normalizePath(p: string | undefined): string {
		if (!p) return '';
		return p.replace(/\\/g, '/');
	}

	let copiedUrl = $state(false);
	let copiedPath = $state(false);
	let copiedHash = $state(false);

	let copiedStates = $state<Record<string, boolean>>({});
	async function copyText(text: string, key: string) {
		if (!text) return;
		try {
			await navigator.clipboard.writeText(text);
			copiedStates[key] = true;
			setTimeout(() => {
				copiedStates[key] = false;
			}, 2000);
		} catch (e) {
			console.error(e);
		}
	}

	async function copyUrl(url: string | undefined) {
		if (!url) return;
		try {
			await navigator.clipboard.writeText(url);
			copiedUrl = true;
			setTimeout(() => (copiedUrl = false), 2000);
		} catch (e) {
			console.error(e);
		}
	}

	async function copyPath(path: string | undefined) {
		if (!path) return;
		try {
			await navigator.clipboard.writeText(normalizePath(path));
			copiedPath = true;
			setTimeout(() => (copiedPath = false), 2000);
		} catch (e) {
			console.error(e);
		}
	}

	async function saveOptions() {
		if (!task || !task.gid) return;
		isSavingOptions = true;
		try {
			const toUpdate: Record<string, string> = {};
			const keys = [
				'user-agent',
				'referer',
				'dir',
				'split',
				'max-connection-per-server',
				'disk-cache',
				'all-proxy',
				'header',
				'http-user',
				'http-passwd',
				'load-cookies',
				'bt-tracker'
			];
			for (const key of keys) {
				if (editableOptions[key] !== undefined && editableOptions[key] !== taskOptions[key]) {
					toUpdate[key] = editableOptions[key];
				}
			}
			if (Object.keys(toUpdate).length > 0) {
				await changeOption(task.gid, toUpdate);
				taskOptions = { ...taskOptions, ...toUpdate };
			}
		} catch (e) {
			console.error('Failed to save options', e);
		} finally {
			isSavingOptions = false;
		}
	}
</script>

{#if appState.isInfoCardOpen && task}
	<div
		role="button"
		tabindex="0"
		class="fixed inset-0 z-50 flex cursor-default items-center justify-center bg-transparent p-4 backdrop-blur-sm transition-opacity"
		onkeydown={(e) => {
			if (e.key === 'Escape' || e.key === 'Enter') close();
		}}
	>
		<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
		<div
			role="dialog"
			tabindex="-1"
			class="atacama-glass flex max-h-[85vh] w-full max-w-5xl cursor-auto flex-col overflow-hidden rounded-xl bg-surface-container-high/85 transition-all duration-200 ease-out"
			onclick={(e) => e.stopPropagation()}
			onkeydown={(e) => e.stopPropagation()}
		>
			<div class="flex shrink-0 flex-col border-b border-outline-variant/30">
				<div class="flex items-start justify-between p-6 pb-4 sm:p-8">
					<div>
						<h2 class="text-xl font-semibold tracking-tight text-on-surface">Task information</h2>
					</div>
					<button
						onclick={close}
						class="state-layer atacama-icon-btn-morph flex h-10 w-10 cursor-pointer items-center justify-center text-on-surface-variant outline-none"
						aria-label="Close Info"
						title="Close"
					>
						✕
					</button>
				</div>
				<div
					class="custom-scrollbar flex scrollbar-none gap-2 overflow-x-auto px-6 pb-4 whitespace-nowrap sm:px-8"
				>
					<button
						class="state-layer atacama-shape-morph text-sm font-medium cursor-pointer px-4 py-2 font-medium transition-colors outline-none {activeTab ===
						'general'
							? 'bg-secondary-container text-on-secondary-container'
							: 'text-on-surface hover:bg-surface-variant'}"
						onclick={() => (activeTab = 'general')}
					>
						General
					</button>
					<button
						class="state-layer atacama-shape-morph text-sm font-medium cursor-pointer px-4 py-2 font-medium transition-colors outline-none {activeTab ===
						'activity'
							? 'bg-secondary-container text-on-secondary-container'
							: 'text-on-surface hover:bg-surface-variant'}"
						onclick={() => (activeTab = 'activity')}
					>
						Activity
					</button>
					<button
						class="state-layer atacama-shape-morph text-sm font-medium cursor-pointer px-4 py-2 font-medium transition-colors outline-none {activeTab ===
						'options'
							? 'bg-secondary-container text-on-secondary-container'
							: 'text-on-surface hover:bg-surface-variant'}"
						onclick={() => (activeTab = 'options')}
					>
						Options
					</button>
					<button
						class="state-layer atacama-shape-morph text-sm font-medium cursor-pointer px-4 py-2 font-medium transition-colors outline-none {activeTab ===
						'sources'
							? 'bg-secondary-container text-on-secondary-container'
							: 'text-on-surface hover:bg-surface-variant'}"
						onclick={() => (activeTab = 'sources')}
					>
						Sources
					</button>
					{#if task.isTorrent}
						<button
							class="state-layer atacama-shape-morph text-sm font-medium cursor-pointer px-4 py-2 font-medium transition-colors outline-none {activeTab ===
							'peers'
								? 'bg-secondary-container text-on-secondary-container'
								: 'text-on-surface hover:bg-surface-variant'}"
							onclick={() => (activeTab = 'peers')}
						>
							Peers
						</button>
						<button
							class="state-layer atacama-shape-morph text-sm font-medium cursor-pointer px-4 py-2 font-medium transition-colors outline-none {activeTab ===
							'trackers'
								? 'bg-secondary-container text-on-secondary-container'
								: 'text-on-surface hover:bg-surface-variant'}"
							onclick={() => (activeTab = 'trackers')}
						>
							Trackers
						</button>
					{/if}
				</div>
			</div>

			<div class="overflow-y-auto p-6 sm:p-8">
				{#if activeTab === 'general'}
					<GeneralTab
						{task}
						{peers}
						{normalizePath}
						{copyText}
						{copiedStates}
						{copyUrl}
						{copyPath}
						{copiedUrl}
						{copiedPath}
					/>
				{:else if activeTab === 'activity'}
					<ActivityTab {task} {sectorBlocks} />
				{:else if activeTab === 'options'}
					<OptionsTab
						{task}
						bind:editableOptions
						{isEditable}
						{saveOptions}
						{isSavingOptions}
						bind:activeTab
					/>
				{:else if activeTab === 'sources'}
					<SourcesTab {task} {copyText} {copiedStates} />
				{:else if activeTab === 'peers' && task.isTorrent}
					<PeersTab {peers} onlySeeders={false} {copyText} {copiedStates} />
				{:else if activeTab === 'seeders' && task.isTorrent}
					<PeersTab {peers} onlySeeders={true} {copyText} {copiedStates} />
				{:else if activeTab === 'trackers' && task.isTorrent}
					<TrackersTab {task} {copyText} {copiedStates} />
				{/if}
			</div>
		</div>
	</div>
{/if}
