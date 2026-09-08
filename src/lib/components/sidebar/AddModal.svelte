<script lang="ts">
	import { appState } from '$lib/state/appState.svelte';
	import {
		addUri,
		addTorrent,
		tellStatus,
		importSessionCookie,
		readAria2Conf
	} from '$lib/services/aria2';
	import TorrentDropzone from './TorrentDropzone.svelte';
	import AddModalAdvancedOptions from './AddModalAdvancedOptions.svelte';
	import { onMount, onDestroy } from 'svelte';
	import { listen, type UnlistenFn } from '@tauri-apps/api/event';
	import { invoke } from '@tauri-apps/api/core';
	import { open } from '@tauri-apps/plugin-dialog';

	let urlInput = $state('');
	let isSubmitting = $state(false);
	let isDragging = $state(false);
	let fileInput: HTMLInputElement | undefined = $state();

	// Attached Torrent State
	let attachedTorrentBase64 = $state('');
	let attachedTorrentName = $state('');

	// Advanced Options State
	let showAdvanced = $state(false);
	let advDir = $state('');
	let advOut = $state('');
	let advSplit = $state('');
	let advMaxConnections = $state('');
	let advAllProxy = $state('');
	let advDiskCache = $state('');
	let advHttpUser = $state('');
	let advHttpPasswd = $state('');
	let advHeaders = $state('');
	let advUserAgent = $state('');
	let advCookiePath = $state('');
	let advBtTracker = $state('');

	let unlistenDrop: UnlistenFn | undefined;
	let unlistenDragOver: UnlistenFn | undefined;
	let unlistenDragLeave: UnlistenFn | undefined;

	onMount(async () => {
		unlistenDragOver = await listen('tauri://drag-enter', () => {
			if (appState.isAddModalOpen) isDragging = true;
		});

		unlistenDragLeave = await listen('tauri://drag-leave', () => {
			isDragging = false;
		});

		unlistenDrop = await listen<{ paths: string[] }>('tauri://drag-drop', async (event) => {
			isDragging = false;
			if (!appState.isAddModalOpen) return;

			const paths = event.payload.paths;
			if (paths && paths.length > 0) {
				const filePath = paths[0];
				if (filePath.endsWith('.torrent')) {
					try {
						const bytes = await invoke<number[]>('read_file_bytes', { path: filePath });
						// Convert bytes to base64
						let binary = '';
						const len = bytes.length;
						for (let i = 0; i < len; i++) {
							binary += String.fromCharCode(bytes[i]);
						}
						const base64 = btoa(binary);
						attachedTorrentBase64 = base64;
						attachedTorrentName = filePath.split(/[\\/]/).pop() || 'torrent_file.torrent';
					} catch (e) {
						console.error(e);
						alert('Failed to read torrent file');
					}
				} else {
					alert('Only .torrent files are supported.');
				}
			}
		});
	});

	$effect(() => {
		if (appState.isAddModalOpen) {
			loadDefaultConfig();
			if (appState.addModalUrl) {
				urlInput = appState.addModalUrl;
				appState.addModalUrl = ''; // Clear URL state to prevent persistence across modal toggles
			}
		}
	});

	async function loadDefaultConfig() {
		try {
			const confString = await readAria2Conf();
			if (confString) {
				const lines = confString.split('\n');
				for (const line of lines) {
					const [key, ...valueParts] = line.split('=');
					if (key && valueParts.length > 0) {
						const value = valueParts.join('=').trim();
						switch (key.trim()) {
							case 'dir':
								advDir = value;
								break;
							case 'split':
								advSplit = value;
								break;
							case 'max-connection-per-server':
								advMaxConnections = value;
								break;
							case 'all-proxy':
								advAllProxy = value;
								break;
							case 'disk-cache':
								advDiskCache = value;
								break;
							case 'bt-tracker':
								advBtTracker = value;
								break;
						}
					}
				}
			}
		} catch (e) {
			console.error('Failed to load global config for AddModal', e);
		}
	}

	onDestroy(() => {
		if (unlistenDrop) unlistenDrop();
		if (unlistenDragOver) unlistenDragOver();
		if (unlistenDragLeave) unlistenDragLeave();
	});

	function buildAdvancedOptions(): Record<string, any> {
		let opts: Record<string, any> = {};
		if (!showAdvanced) return opts;

		if (advDir.trim()) opts['dir'] = advDir.trim();
		if (advOut.trim()) opts['out'] = advOut.trim();
		if (advSplit.trim()) opts['split'] = advSplit.trim();
		if (advMaxConnections.trim()) opts['max-connection-per-server'] = advMaxConnections.trim();
		if (advDiskCache.trim()) opts['disk-cache'] = advDiskCache.trim();
		if (advAllProxy.trim()) opts['all-proxy'] = advAllProxy.trim();
		if (advHttpUser.trim()) opts['http-user'] = advHttpUser.trim();
		if (advHttpPasswd.trim()) opts['http-passwd'] = advHttpPasswd.trim();
		if (advUserAgent.trim()) opts['user-agent'] = advUserAgent.trim();
		if (advCookiePath.trim()) opts['load-cookies'] = advCookiePath.trim();
		if (advBtTracker.trim()) opts['bt-tracker'] = advBtTracker.trim();

		if (advHeaders.trim()) {
			const headerArray = advHeaders
				.split('\n')
				.map((h) => h.trim())
				.filter((h) => h);
			if (headerArray.length > 0) {
				opts['header'] = headerArray;
			}
		}

		return opts;
	}

	async function handleSelectDirectory() {
		try {
			const selected = await open({
				directory: true,
				multiple: false,
				title: 'Select Download Directory'
			});

			if (selected) {
				advDir = typeof selected === 'string' ? selected : selected[0];
			}
		} catch (err) {
			console.error('Directory select error:', err);
			alert('Failed to select directory.');
		}
	}

	async function handleImportCookie() {
		try {
			const selected = await open({
				directory: false,
				multiple: false,
				filters: [{ name: 'Text', extensions: ['txt'] }],
				title: 'Select Cookies.txt File'
			});

			if (selected) {
				const path = typeof selected === 'string' ? selected : selected[0];
				advCookiePath = await importSessionCookie(path);
			}
		} catch (err) {
			console.error('Cookie import error:', err);
			alert('Failed to import session cookies.');
		}
	}

	async function handleSubmit() {
		if (!urlInput.trim() && !attachedTorrentBase64) return;

		if (attachedTorrentBase64) {
			await processBase64Torrent(attachedTorrentBase64);
			return;
		}

		isSubmitting = true;
		try {
			const url = urlInput.trim();

			// Check if any plugin wants to intercept this URL (e.g. YT-DLP)
			if (window.AtacamaAPI && window.AtacamaAPI.ui && window.AtacamaAPI.ui.interceptUrl) {
				if (window.AtacamaAPI.ui.interceptUrl(url)) {
					appState.isAddModalOpen = false;
					urlInput = '';
					return;
				}
			}

			const options = buildAdvancedOptions();

			const isMagnet = url.startsWith('magnet:');
			if (isMagnet) {
				options['pause-metadata'] = 'true';

				// Extract infoHash to save original magnet url
				const match = url.match(/urn:btih:([a-zA-Z0-9]+)/i);
				if (match && match[1] && typeof window !== 'undefined') {
					localStorage.setItem('atacama_magnet_url_' + match[1].toLowerCase(), url);
				}
				delete options['out'];
			}

			await addUri([url], options);

			appState.isAddModalOpen = false;
			urlInput = '';
		} catch (error) {
			alert('Failed to add download. Ensure Aria2 engine is running.');
		} finally {
			isSubmitting = false;
		}
	}

	async function processBase64Torrent(base64: string) {
		try {
			isSubmitting = true;
			const options = buildAdvancedOptions();
			options['pause'] = 'true';
			delete options['out'];
			const gid = await addTorrent(base64, options);
			// Allow some time for Aria2 to process metadata
			await new Promise((r) => setTimeout(r, 200));
			const status = await tellStatus(gid);

			appState.isAddModalOpen = false;
			urlInput = '';
			attachedTorrentBase64 = '';
			attachedTorrentName = '';

			appState.torrentModalData = {
				gid: status.gid,
				files: status.files,
				dir: status.dir || '',
				bittorrent: status.bittorrent
			};
			appState.isTorrentModalOpen = true;
		} catch (error) {
			console.error(error);
			alert('Failed to add torrent.');
		} finally {
			isSubmitting = false;
		}
	}

	async function processTorrentFile(file: File) {
		if (!file.name.endsWith('.torrent')) {
			alert('Only .torrent files are supported.');
			return;
		}

		const reader = new FileReader();
		reader.onload = async (e) => {
			const result = e.target?.result as string;
			const base64 = result.split(',')[1];
			attachedTorrentBase64 = base64;
			attachedTorrentName = file.name;
		};
		reader.readAsDataURL(file);
	}

	function handleDragOver(e: DragEvent) {
		e.preventDefault();
		isDragging = true;
	}

	function handleDragLeave() {
		isDragging = false;
	}

	function handleDrop(e: DragEvent) {
		e.preventDefault();
		isDragging = false;

		const files = e.dataTransfer?.files;
		if (files && files.length > 0) {
			processTorrentFile(files[0]);
		}
	}

	function handleFileSelect(e: Event) {
		const target = e.target as HTMLInputElement;
		if (target.files && target.files.length > 0) {
			processTorrentFile(target.files[0]);
		}
	}

	function close() {
		appState.isAddModalOpen = false;
		urlInput = '';
		attachedTorrentBase64 = '';
		attachedTorrentName = '';
		showAdvanced = false;
		advDir = '';
		advOut = '';
		advSplit = '';
		advMaxConnections = '';
		advDiskCache = '';
		advAllProxy = '';
		advHttpUser = '';
		advHttpPasswd = '';
		advHeaders = '';
		advUserAgent = '';
		advCookiePath = '';
	}
</script>

{#if appState.isAddModalOpen}
	<div
		class="fixed inset-0 z-50 flex items-center justify-center bg-transparent p-4 backdrop-blur-sm transition-opacity"
	>
		<div
			role="dialog"
			tabindex="-1"
			aria-label="Add New Download Modal"
			class="atacama-glass flex max-h-[85vh] w-full flex-col overflow-hidden rounded-xl bg-surface-container-high/85 shadow-elevation-3 transition-all duration-300 ease-emphasized {isDragging
				? 'scale-105 ring-4 ring-primary'
				: ''} {showAdvanced ? 'max-w-4xl' : 'max-w-xl'}"
			ondragover={handleDragOver}
			ondragleave={handleDragLeave}
			ondrop={handleDrop}
		>
			<div class="shrink-0 p-6 pb-4">
				<h2 class="text-xl font-semibold tracking-tight text-on-surface">Add new download</h2>
				<p class="text-sm mt-4 text-on-surface-variant">
					Enter a URL or drag and drop a .torrent file below.
				</p>
			</div>

			<form
				class="flex flex-1 flex-col overflow-hidden"
				onsubmit={(e) => {
					e.preventDefault();
					handleSubmit();
				}}
			>
				<div class="flex-1 overflow-y-auto p-6">
					<div class="flex w-full flex-col gap-8 md:flex-row">
						<!-- Left Column: Primary Inputs -->
						<div class="flex min-w-0 flex-1 flex-col gap-6">
							<div class="flex flex-col gap-2">
								<label for="url" class="text-xs font-medium text-on-surface">Download URL</label>
								<div class="relative w-full">
									<input
										id="url"
										type="url"
										bind:value={urlInput}
										placeholder="https://example.com/file.zip or magnet link"
										autocomplete="off"
										class="text-base w-full rounded-lg border border-outline bg-surface px-4 py-3 pr-10 text-on-surface transition-colors outline-none focus:border-primary focus:ring-1 focus:ring-primary"
									/>
									{#if urlInput}
										<div
											class="absolute top-1/2 right-3 flex -translate-y-1/2 items-center justify-center"
										>
											<button
												type="button"
												onclick={() => (urlInput = '')}
												class="state-layer atacama-icon-btn-morph flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-on-surface-variant outline-none"
												title="Clear URL"
											>
												<i class="fa-solid fa-times text-lg"></i>
											</button>
										</div>
									{/if}
								</div>
							</div>

							<TorrentDropzone
								bind:attachedTorrentName
								bind:attachedTorrentBase64
								bind:fileInput
								{handleFileSelect}
							/>

							<div
								class="mt-auto flex items-center justify-between border-t border-outline-variant pt-4"
							>
								<h3 class="text-sm font-semibold tracking-tight text-on-surface">Advanced options</h3>
								<button
									type="button"
									role="switch"
									aria-checked={showAdvanced}
									onclick={() => (showAdvanced = !showAdvanced)}
									class="relative inline-flex h-8 w-14 shrink-0 cursor-pointer items-center rounded-full border-2 transition-colors duration-200 ease-in-out focus:outline-none {showAdvanced
										? 'border-primary bg-primary'
										: 'border-outline bg-surface-container-highest'}"
								>
									<span class="sr-only">Toggle Advanced Options</span>
									<span
										class="inline-block h-6 w-6 transform rounded-full ring-0 transition-transform duration-200 ease-in-out {showAdvanced
											? 'translate-x-6 bg-on-primary'
											: 'translate-x-1 bg-outline'}"
									></span>
								</button>
							</div>
						</div>

						{#if showAdvanced}
							<!-- Right Column: Advanced Options -->
							<div
								class="flex min-w-[300px] flex-1 flex-col gap-4 border-t border-outline-variant pt-6 md:border-t-0 md:border-l md:pt-0 md:pl-8"
							>
								<AddModalAdvancedOptions
									bind:advDir
									bind:advOut
									bind:advSplit
									bind:advMaxConnections
									bind:advAllProxy
									bind:advDiskCache
									bind:advHttpUser
									bind:advHttpPasswd
									bind:advHeaders
									bind:advUserAgent
									bind:advCookiePath
									bind:advBtTracker
									{handleSelectDirectory}
									{handleImportCookie}
								/>
							</div>
						{/if}
					</div>
				</div>

				<div class="flex shrink-0 justify-end gap-2 p-6 pt-4">
					<button
						type="button"
						onclick={close}
						class="state-layer atacama-shape-morph text-sm font-medium cursor-pointer rounded-full px-6 py-2.5 text-primary outline-none"
						disabled={isSubmitting}
					>
						Cancel
					</button>
					<button
						type="submit"
						class="state-layer atacama-shape-morph text-sm font-medium flex cursor-pointer items-center justify-center rounded-full bg-primary px-6 py-2.5 text-on-primary outline-none disabled:opacity-50"
						disabled={isSubmitting || (!urlInput.trim() && !attachedTorrentBase64)}
					>
						{#if isSubmitting}
							<i class="fa-solid fa-spinner fa-spin mr-2"></i> Processing...
						{:else}
							Add task
						{/if}
					</button>
				</div>
			</form>
		</div>
	</div>
{/if}
