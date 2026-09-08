import { appState } from '$lib/state/appState.svelte';
import { invoke } from '@tauri-apps/api/core';
import { resolveTaskMetadata, getTaskStatus, calculateShareRatio } from './torrent';

const RPC_URL = 'http://127.0.0.1:6800/jsonrpc';

function formatBytes(bytes: number, decimals = 2): string {
	if (bytes === 0) return '0 B';
	const k = 1024;
	const dm = decimals < 0 ? 0 : decimals;
	const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
	const i = Math.floor(Math.log(bytes) / Math.log(k));
	return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
}

async function callRpc(method: string, params: any[] = []) {
	const payload = {
		jsonrpc: '2.0',
		id: crypto.randomUUID(),
		method: `aria2.${method}`,
		params: params
	};

	const response = await fetch(RPC_URL, {
		method: 'POST',
		headers: {
			Accept: 'application/json',
			'Content-Type': 'application/json'
		},
		body: JSON.stringify(payload)
	});

	if (!response.ok) throw new Error(`HTTP Error: ${response.status}`);
	const data = await response.json();
	if (data.error) throw new Error(data.error.message);
	return data.result;
}

// Core Aria2 control functions

async function cleanupTaskCookies(gid: string) {
	try {
		const options = await getOption(gid);
		if (options && options['load-cookies']) {
			const cookiePath = options['load-cookies'];
			if (cookiePath.includes('/sessions/cookie_') || cookiePath.includes('\\sessions\\cookie_')) {
				await invoke('delete_file', { filePath: cookiePath });
			}
		}
	} catch (e) {
		// Ignore if task or options are inaccessible
	}
}

export async function pauseTask(gid: string) {
	return callRpc('pause', [gid]);
}

export async function resumeTask(gid: string) {
	return callRpc('unpause', [gid]);
}

function saveTaskToCustomFinishedTasks(gid: string, forceStatus?: string) {
	if (typeof window === 'undefined') return;
	const allTasks = [...appState.activeTasks, ...appState.waitingTasks, ...appState.finishedTasks];
	const task = allTasks.find((t: any) => t.gid === gid || t.id === gid);
	if (!task) return;

	let stored = [];
	try {
		stored = JSON.parse(localStorage.getItem('atacama_custom_finished_tasks') || '[]');
	} catch (e) {}

	const customTask = {
		...task,
		id: task.gid || task.id,
		finalStatus: forceStatus || task.status || task.finalStatus || 'completed',
		isCustom: true,
		url: task.url || task.sourceUrl,
		completionDate: task.completionDate || new Date().toLocaleString()
	};
	if (
		customTask.finalStatus === 'active' ||
		customTask.finalStatus === 'downloading' ||
		customTask.finalStatus === 'seeding' ||
		customTask.finalStatus === 'paused'
	) {
		customTask.finalStatus = 'completed';
	}

	const existingIdx = stored.findIndex((t: any) => t.id === customTask.id);
	if (existingIdx !== -1) {
		stored[existingIdx] = { ...stored[existingIdx], ...customTask, timestamp: Date.now() };
	} else {
		customTask.timestamp = Date.now();
		stored.unshift(customTask);
	}

	try {
		localStorage.setItem('atacama_custom_finished_tasks', JSON.stringify(stored));
	} catch (e) {}
}

// Remove cancelled task entry from local storage custom finished tasks
function removeFromCustomFinishedTasks(gid: string) {
	if (typeof window === 'undefined') return;
	try {
		const stored: any[] = JSON.parse(localStorage.getItem('atacama_custom_finished_tasks') || '[]');
		const updated = stored.filter((t: any) => t.id !== gid && t.gid !== gid);
		localStorage.setItem('atacama_custom_finished_tasks', JSON.stringify(updated));
	} catch (e) {
		// Ignore storage exceptions
	}
}

export async function cancelTask(gid: string, statusOverride: string = 'completed') {
	saveTaskToCustomFinishedTasks(gid, statusOverride);
	await cleanupTaskCookies(gid);
	const res = await callRpc('remove', [gid]);
	try {
		await callRpc('saveSession');
	} catch (e) {}
	return res;
}

// Stop a task and record its status in the finished tasks list
export async function forceRemove(gid: string, statusOverride: string = 'completed') {
	saveTaskToCustomFinishedTasks(gid, statusOverride);
	await cleanupTaskCookies(gid);
	const res = await callRpc('forceRemove', [gid]);
	try {
		await callRpc('saveSession');
	} catch (e) {}
	return res;
}

// Completely cancel a task and purge all associated metadata and files
export async function cancelAndDeleteTask(
	gid: string,
	filePath?: string,
	isTorrent: boolean = false,
	dir?: string
) {
	// Retrieve task data from state to access file and BitTorrent metadata
	const allTasks = [...appState.activeTasks, ...appState.waitingTasks, ...appState.finishedTasks];
	const task = allTasks.find((t: any) => t.gid === gid || t.id === gid);

	// Clean up cookies and task history
	await cleanupTaskCookies(gid);
	cleanupTaskMetadata(gid);
	removeFromCustomFinishedTasks(gid);

	// Force remove task from Aria2 to release file handles
	let res: any;
	try {
		res = await callRpc('forceRemove', [gid]);
	} catch (e) {}

	try {
		await callRpc('removeDownloadResult', [gid]);
	} catch (e) {}

	// Determine the appropriate target path for file or directory deletion
	let trashTarget = filePath;

	if (task && isTorrent && task.files && task.files.length > 0) {
		if (task.files.length === 1) {
			// Handle single-file torrents
			trashTarget = task.files[0].path || filePath;
		} else if (dir) {
			// Handle multi-file torrents
			const bittorrentName = task.bittorrent?.info?.name;

			if (bittorrentName) {
				// Use the root folder name from torrent metadata
				const separator = dir.includes('\\') ? '\\' : '/';
				trashTarget = `${dir}${dir.endsWith(separator) ? '' : separator}${bittorrentName}`;
			} else {
				// Fallback to extracting the root folder from the first file path if metadata is missing
				const firstFile = task.files[0].path;
				if (firstFile && firstFile.startsWith(dir)) {
					// Strip the base directory to isolate the relative path
					const relativePath = firstFile.substring(dir.length).replace(/^[\\/]+/, '');
					const parts = relativePath.split(/[\\/]/);

					if (parts.length > 1) {
						const separator = dir.includes('\\') ? '\\' : '/';
						trashTarget = `${dir}${dir.endsWith(separator) ? '' : separator}${parts[0]}`;
					}
				}
			}
		}
	}

	// Execute file or folder deletion via Tauri system command
	if (trashTarget) {
		try {
			await invoke('move_to_trash', { filePath: trashTarget });
		} catch (e) {
			console.error('Failed to trash file/folder:', e);
		}
	}

	// Save Aria2 session state
	try {
		await callRpc('saveSession');
	} catch (e) {}

	// Remove task from application state
	appState.activeTasks = appState.activeTasks.filter((t: any) => t.gid !== gid);
	appState.waitingTasks = appState.waitingTasks.filter((t: any) => t.gid !== gid);
	appState.finishedTasks = appState.finishedTasks.filter((t: any) => t.id !== gid && t.gid !== gid);

	return res;
}

export async function pauseAll() {
	return callRpc('pauseAll');
}

export async function unpauseAll() {
	return callRpc('unpauseAll');
}

function cleanupTaskMetadata(gid: string) {
	if (typeof window === 'undefined') return;

	// Retrieve infoHash from task state
	const allTasks = [...appState.activeTasks, ...appState.waitingTasks, ...appState.finishedTasks];
	const task = allTasks.find((t: any) => t.gid === gid);

	if (task) {
		if (task.infoHash) {
			const hash = task.infoHash.toLowerCase();
			localStorage.removeItem('atacama_magnet_' + hash);
			localStorage.removeItem('atacama_magnet_url_' + hash);
		}
	}

	localStorage.removeItem('atacama_proc_magnet_modal_' + gid);
	localStorage.removeItem('atacama_proc_metadata_' + gid);

	// Clean up metadata dictionary caches in local storage
	try {
		const storedDates = JSON.parse(localStorage.getItem('atacama_completion_dates') || '{}');
		if (storedDates[gid]) {
			delete storedDates[gid];
			localStorage.setItem('atacama_completion_dates', JSON.stringify(storedDates));
		}

		const storedTs = JSON.parse(localStorage.getItem('atacama_completion_timestamps') || '{}');
		if (storedTs[gid]) {
			delete storedTs[gid];
			localStorage.setItem('atacama_completion_timestamps', JSON.stringify(storedTs));
		}

		const creationDates = JSON.parse(localStorage.getItem('atacama_task_creation_dates') || '{}');
		if (creationDates[gid]) {
			delete creationDates[gid];
			localStorage.setItem('atacama_task_creation_dates', JSON.stringify(creationDates));
		}
	} catch (e) {
		// Ignore storage exceptions
	}
}

export async function forceRemoveAll(tasks: any[]) {
	// Execute force removals in parallel since Aria2 lacks a native removeAll method
	const promises = tasks.map(async (task) => {
		await cleanupTaskCookies(task.gid);
		cleanupTaskMetadata(task.gid);

		if (!task.isTorrent && task.status !== 'seeding' && task.status !== 'completed') {
			saveTaskToCustomFinishedTasks(task.gid, 'error');
			if (task.filePath) {
				try {
					await invoke('move_to_trash', { filePath: task.filePath });
				} catch (e) {}
			}
		} else {
			saveTaskToCustomFinishedTasks(task.gid, 'completed');
		}

		return callRpc('forceRemove', [task.gid]).catch(() => {});
	});
	return Promise.all(promises);
}

export async function removeDownloadResult(gid: string) {
	saveTaskToCustomFinishedTasks(gid, 'completed');
	await cleanupTaskCookies(gid);
	cleanupTaskMetadata(gid);
	return callRpc('removeDownloadResult', [gid]);
}

export async function purgeDownloadResult() {
	if (appState.finishedTasks && appState.finishedTasks.length > 0) {
		for (const task of appState.finishedTasks) {
			await cleanupTaskCookies(task.gid);
			cleanupTaskMetadata(task.gid);
		}
	}
	const res = await callRpc('purgeDownloadResult', []);
	if (typeof window !== 'undefined') {
		try {
			localStorage.removeItem('atacama_completion_dates');
			localStorage.removeItem('atacama_custom_finished_tasks');
		} catch (e) {
			// Ignore storage exceptions
		}
	}
	return res;
}

export async function addUri(urls: string[], options: Record<string, any> = {}) {
	if (typeof window !== 'undefined') {
		urls.forEach((url) => {
			const match = url.match(/btih:([a-zA-Z0-9]+)/i);
			if (match) {
				localStorage.setItem('atacama_magnet_' + match[1].toLowerCase(), 'true');
			}
		});
	}
	return callRpc('addUri', [urls, options]);
}

export async function getPeers(gid: string) {
	return callRpc('getPeers', [gid]);
}

export async function addTorrent(base64: string, options: Record<string, any> = {}) {
	return callRpc('addTorrent', [base64, [], options]);
}

export async function tellStatus(gid: string, keys?: string[]) {
	return callRpc('tellStatus', keys ? [gid, keys] : [gid]);
}

export async function getOption(gid: string) {
	return callRpc('getOption', [gid]);
}

export async function changeOption(gid: string, options: Record<string, string>) {
	return callRpc('changeOption', [gid, options]);
}

// Global configuration handlers

export async function getGlobalOption() {
	return callRpc('getGlobalOption');
}

export async function changeGlobalOption(options: Record<string, string>) {
	return callRpc('changeGlobalOption', [options]);
}

export async function readAria2Conf(): Promise<string> {
	try {
		return await invoke<string>('read_aria2_conf');
	} catch (e) {
		console.error('Failed to read aria2.conf:', e);
		return '';
	}
}

export async function saveAria2Conf(conf: string): Promise<void> {
	try {
		await invoke('save_aria2_conf', { conf });
		// Restart engine to apply static settings
		await invoke('start_aria2_engine');
	} catch (e) {
		console.error('Failed to save aria2.conf:', e);
		throw e;
	}
}

export async function getDefaultConf(): Promise<Record<string, string>> {
	try {
		const confString = await invoke<string>('get_default_conf');
		const map: Record<string, string> = {};
		if (confString) {
			const lines = confString.split('\n');
			for (const line of lines) {
				const [key, ...valueParts] = line.split('=');
				if (key && key.trim() && valueParts.length > 0) {
					map[key.trim()] = valueParts.join('=').trim();
				}
			}
		}
		return map;
	} catch (e) {
		console.error('Failed to get default conf:', e);
		return {};
	}
}

// Synchronize all task categories from Aria2
export async function synchronizeTasks() {
	if (!appState.isConnected) return;

	try {
		// Define required RPC keys for task synchronization
		const keys = [
			'gid',
			'status',
			'totalLength',
			'completedLength',
			'downloadSpeed',
			'uploadSpeed',
			'files',
			'connections',
			'numSeeders',
			'bittorrent',
			'dir',
			'bitfield',
			'numPieces',
			'pieceLength',
			'following',
			'belongsTo',
			'infoHash'
		];

		// Fetch active, waiting, and stopped tasks in parallel
		const [activeRaw, waitingRaw, stoppedRaw] = await Promise.all([
			callRpc('tellActive', [keys]),
			callRpc('tellWaiting', [0, 1000, keys]),
			callRpc('tellStopped', [0, 1000, keys])
		]);

		let taskCreationDates: Record<string, string> = {};
		let datesUpdated = false;
		if (typeof window !== 'undefined') {
			try {
				taskCreationDates = JSON.parse(localStorage.getItem('atacama_task_creation_dates') || '{}');
			} catch (e) {}
		}

		// Map raw active and waiting task data to state objects
		const mapTask = (task: any) => {
			const total = parseInt(task.totalLength) || 0;
			const completed = parseInt(task.completedLength) || 0;
			const dlSpeed = parseInt(task.downloadSpeed) || 0;
			const ulSpeed = parseInt(task.uploadSpeed) || 0;
			const remaining = total - completed;

			const { filename, sourceUrl, filePath, isTorrent } = resolveTaskMetadata(task);
			const dir = task.dir || '';

			const progress = total > 0 ? Math.round((completed / total) * 100) : 0;

			let eta = 'Unknown';
			if (dlSpeed > 0 && total > completed) {
				const seconds = (total - completed) / dlSpeed;
				const mins = Math.floor(seconds / 60);
				const secs = Math.floor(seconds % 60);
				eta = mins > 0 ? `${mins}m ${secs}s` : `${secs}s`;
			}

			const connections = task.connections || '0';
			const seeders = task.numSeeders || '0';
			const bittorrent = task.bittorrent || {};
			const info = bittorrent.info || {};

			const author = bittorrent.author || info.author || '';
			const comment = bittorrent.comment || info.comment || '';
			let creationDate = bittorrent.creationDate
				? new Date(parseInt(bittorrent.creationDate) * 1000).toLocaleString()
				: info.creationDate
					? new Date(parseInt(info.creationDate) * 1000).toLocaleString()
					: '';

			if (!creationDate) {
				if (taskCreationDates[task.gid]) {
					creationDate = taskCreationDates[task.gid];
				} else {
					creationDate = new Date().toLocaleString();
					taskCreationDates[task.gid] = creationDate;
					datesUpdated = true;
				}
			}

			return {
				gid: task.gid,
				filename,
				progress,
				downloadSpeed: dlSpeed > 0 ? `${formatBytes(dlSpeed)}/s` : '0 KB/s',
				uploadSpeed: ulSpeed > 0 ? `${formatBytes(ulSpeed)}/s` : '0 KB/s',
				totalLength: total,
				uploadLength: parseInt(task.uploadLength) || 0,
				size: formatBytes(total),
				remainingSize: formatBytes(remaining),
				completedSize: formatBytes(completed),
				eta,
				sourceUrl,
				status: getTaskStatus(task, total, completed),
				shareRatio: calculateShareRatio(parseInt(task.uploadLength) || 0, completed),
				filePath,
				connections,
				seeders,
				isTorrent,
				dir,
				author,
				comment,
				creationDate,
				bitfield: task.bitfield || '',
				numPieces: parseInt(task.numPieces) || 0,
				pieceLength: parseInt(task.pieceLength) || 0,
				infoHash: task.infoHash || '',
				files: task.files || [],
				bittorrent: task.bittorrent
			};
		};

		appState.activeTasks = activeRaw.map(mapTask);
		appState.waitingTasks = waitingRaw.map(mapTask);

		// Handle native metadata resolution for tasks with following items
		waitingRaw.forEach((task: any) => {
			if (task.status === 'paused' && task.following && task.bittorrent && task.bittorrent.info) {
				const procKey = 'atacama_proc_magnet_modal_' + task.gid;
				if (typeof window !== 'undefined' && !localStorage.getItem(procKey)) {
					localStorage.setItem(procKey, 'true');
					appState.torrentModalData = {
						gid: task.gid,
						files: task.files,
						dir: task.dir || '',
						bittorrent: task.bittorrent
					};
					appState.isTorrentModalOpen = true;
					// Automatically remove completed metadata tasks
					callRpc('forceRemove', [task.following]).catch(() => {});
				}
			}
		});

		// Process completed tasks for history tracking
		let customFinishedTasks: any[] = [];
		if (typeof window !== 'undefined') {
			try {
				customFinishedTasks = JSON.parse(
					localStorage.getItem('atacama_custom_finished_tasks') || '[]'
				);
			} catch (e) {
				console.error('Failed to parse custom finished tasks', e);
			}
		}

		const aria2FinishedTasks = stoppedRaw.map((task: any) => {
			const total = parseInt(task.totalLength) || 0;
			const completed = parseInt(task.completedLength) || 0;

			const { filename, sourceUrl, filePath, isTorrent } = resolveTaskMetadata(task);

			const connections = task.connections || '0';
			const seeders = task.numSeeders || '0';
			const bittorrent = task.bittorrent || {};

			let creationDate = '';
			if (task.bittorrent && task.bittorrent.creationDate) {
				creationDate = new Date(parseInt(task.bittorrent.creationDate) * 1000).toLocaleString();
			} else if (task.bittorrent && task.bittorrent.info && task.bittorrent.info.creationDate) {
				creationDate = new Date(
					parseInt(task.bittorrent.info.creationDate) * 1000
				).toLocaleString();
			} else if (taskCreationDates[task.gid]) {
				creationDate = taskCreationDates[task.gid];
			} else {
				creationDate = new Date().toLocaleString();
				taskCreationDates[task.gid] = creationDate;
				datesUpdated = true;
			}

			let taskCompletionDate = 'Unknown';
			let timestamp = 0;
			if (typeof window !== 'undefined') {
				try {
					const storedDates = JSON.parse(localStorage.getItem('atacama_completion_dates') || '{}');
					const storedTs = JSON.parse(
						localStorage.getItem('atacama_completion_timestamps') || '{}'
					);
					if (storedDates[task.gid]) {
						taskCompletionDate = storedDates[task.gid];
						timestamp = storedTs[task.gid] || 0;
					} else {
						taskCompletionDate = new Date().toLocaleString();
						timestamp = Date.now();
						storedDates[task.gid] = taskCompletionDate;
						storedTs[task.gid] = timestamp;
						localStorage.setItem('atacama_completion_dates', JSON.stringify(storedDates));
						localStorage.setItem('atacama_completion_timestamps', JSON.stringify(storedTs));

						// Broadcast download completion events to plugins
						if (window.AtacamaAPI && window.AtacamaAPI.events) {
							const eventName = task.status === 'complete' ? 'download_complete' : 'download_error';
							const pluginTask = { ...task, filename };
							window.AtacamaAPI.events.emit(eventName, pluginTask);
						}
					}
				} catch (e) {
					taskCompletionDate = new Date().toLocaleString();
					timestamp = Date.now();
				}
			} else {
				taskCompletionDate = new Date().toLocaleString();
			}

			return {
				id: task.gid,
				gid: task.gid,
				filename,
				finalStatus: getTaskStatus(task, total, completed),
				completionDate: taskCompletionDate,
				creationDate,
				timestamp,
				size: formatBytes(total),
				url: sourceUrl,
				filePath,
				dir: task.dir,
				isTorrent: !!task.bittorrent,
				files: task.files || [],
				bittorrent: task.bittorrent
			};
		});

		if (datesUpdated && typeof window !== 'undefined') {
			localStorage.setItem('atacama_task_creation_dates', JSON.stringify(taskCreationDates));
		}

		const allFinished = customFinishedTasks.concat(aria2FinishedTasks).filter((t: any) => {
			return !(
				t.files &&
				t.files[0] &&
				typeof t.files[0].path === 'string' &&
				t.files[0].path.includes('[METADATA]')
			);
		});

		// Deduplicate finished tasks by ID, prioritizing custom tasks
		const uniqueFinished = [];
		const seenIds = new Set();
		for (const t of allFinished) {
			const id = t.id || t.gid;
			if (!seenIds.has(id)) {
				seenIds.add(id);
				uniqueFinished.push(t);
			}
		}

		appState.finishedTasks = uniqueFinished.sort((a: any, b: any) => {
			const tsA = a.timestamp || 0;
			const tsB = b.timestamp || 0;
			// Sort tasks by newest timestamp first
			return tsB - tsA;
		});
	} catch (error) {
		console.error('Sync error:', error);
	}
}

export async function getVersion() {
	return callRpc('getVersion');
}

export function startConnectionMonitor() {
	setInterval(async () => {
		try {
			await getVersion();
			if (!appState.isConnected) appState.isConnected = true;
			await synchronizeTasks();
		} catch (error) {
			if (appState.isConnected) {
				appState.isConnected = false;
				appState.activeTasks = [];
				appState.waitingTasks = [];
				appState.finishedTasks = [];
			}
		}
	}, 1000);
}

export async function importCookieFile(sourcePath: string): Promise<string> {
	return await invoke('import_cookie_file', { sourcePath });
}

export async function importSessionCookie(sourcePath: string): Promise<string> {
	return await invoke('import_session_cookie', { sourcePath });
}

export async function deleteCookieFile(): Promise<void> {
	return await invoke('delete_cookie_file');
}

export async function writeCookieFile(content: string): Promise<void> {
	return await invoke('write_cookie_file', { content });
}

export async function getCookiePath(): Promise<string> {
	return await invoke('get_cookie_path');
}
