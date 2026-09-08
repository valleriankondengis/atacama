import { invoke } from '@tauri-apps/api/core';
import { appState } from '../state/appState.svelte';

// System API providing access to hardware info, filesystem operations, and process spawning.
export const systemApi = {
	// Hardware & OS Info
	getOsInfo: async (): Promise<any> => {
		return await invoke('get_os_info');
	},

	getHardwareInfo: async (): Promise<any> => {
		return await invoke('get_hardware_info');
	},

	// File & Directory Management
	getDownloadsDir: async () => {
		try {
			const { getGlobalOption } = await import('../services/aria2');
			const opts = await getGlobalOption();
			if (opts && opts.dir) {
				// Normalize to forward slashes for cross-platform consistency
				return opts.dir.replace(/\\/g, '/');
			}
		} catch (e) {
			console.error('Failed to get aria2 global option:', e);
		}
		return await invoke('get_downloads_dir');
	},

	deleteFile: async (path: string): Promise<void> => {
		await invoke('move_to_trash', { path });
	},

	renameFile: async (oldPath: string, newPath: string): Promise<void> => {
		await invoke('rename_file', { oldPath, newPath });
	},

	moveToTrash: async (filePath: string) => {
		return await invoke('move_to_trash', { filePath });
	},

	openUrl: async (url: string) => {
		try {
			const { openUrl } = await import('@tauri-apps/plugin-opener');
			await openUrl(url);
		} catch (e) {
			console.error('Failed to open URL using plugin-opener:', e);
		}
	},

	// Binary Execution & Background Servers
	executePluginBinary: async (pluginId: string, binaryName: string, args: string[]) => {
		return await invoke('execute_plugin_binary', { pluginId, binaryName, args });
	},

	spawnPluginBinary: async (
		pluginId: string,
		binaryName: string,
		args: string[],
		onOutput: (output: any) => void
	) => {
		const { Channel } = await import('@tauri-apps/api/core');
		const channel = new Channel();
		channel.onmessage = onOutput;
		return await invoke('spawn_plugin_binary', { pluginId, binaryName, args, onOutput: channel });
	},

	openPluginSettings: async (pluginId: string, pluginPath: string, settingsFileName: string) => {
		const { convertFileSrc } = await import('@tauri-apps/api/core');

		let pluginName = pluginId;
		let pluginIcon = '';
		let htmlString = '';

		try {
			const settingsPath = pluginPath + '/' + settingsFileName;
			const bytes = (await invoke('read_file_bytes', { path: settingsPath })) as number[];
			const decoder = new TextDecoder();
			htmlString = decoder.decode(new Uint8Array(bytes));
		} catch (e) {
			console.error('Failed to read settings file:', e);
			htmlString = `<div class="p-6 text-error">Failed to load settings.html</div>`;
		}

		try {
			const pluginsDir = (await invoke('get_plugins_dir')) as string;
			const manifestPath = pluginsDir + '/' + pluginId + '/manifest.json';
			const manifestStr = (await invoke('read_file_bytes', { path: manifestPath })) as number[];
			const decoder = new TextDecoder();
			const manifestJson = JSON.parse(decoder.decode(new Uint8Array(manifestStr)));
			if (manifestJson.name) pluginName = manifestJson.name;
			if (manifestJson.icon)
				pluginIcon = convertFileSrc(pluginsDir + '/' + pluginId + '/' + manifestJson.icon);
		} catch (e) {}

		try {
			const pluginsDir = (await invoke('get_plugins_dir')) as string;
			const styleUrl =
				convertFileSrc(pluginsDir + '/' + pluginId + '/style.css') + '?t=' + Date.now();
			htmlString = `<link rel="stylesheet" href="${styleUrl}">\n` + htmlString;
		} catch (e) {
			console.warn(`Failed to append style.css for ${pluginId}`, e);
		}

		appState.pluginSettingsTitle = pluginName;
		appState.pluginSettingsId = pluginId;
		appState.pluginSettingsHtml = htmlString;
		appState.pluginSettingsIcon = pluginIcon;
		appState.isPluginSettingsModalOpen = true;
	},

	// Plugin Configuration & I/O
	readPluginConfig: async (pluginId: string): Promise<any> => {
		return await invoke('read_plugin_config', { pluginId });
	},

	readPluginManifest: async (pluginId: string): Promise<any> => {
		try {
			const pluginsDir = (await invoke('get_plugins_dir')) as string;
			const manifestPath = pluginsDir + '/' + pluginId + '/manifest.json';
			const bytes = (await invoke('read_file_bytes', { path: manifestPath })) as number[];
			const decoder = new TextDecoder();
			return JSON.parse(decoder.decode(new Uint8Array(bytes)));
		} catch (e) {
			console.error(`Failed to read manifest for ${pluginId}:`, e);
			return null;
		}
	},

	savePluginConfig: async (pluginId: string, config: any): Promise<void> => {
		return await invoke('save_plugin_config', { pluginId, config });
	},

	savePluginFile: async (pluginId: string, filename: string, bytes: number[]): Promise<void> => {
		return await invoke('save_plugin_file', { pluginId, filename, bytes });
	},

	savePluginFileBase64: async (
		pluginId: string,
		filename: string,
		base64Data: string
	): Promise<void> => {
		return await invoke('save_plugin_file_base64', { pluginId, filename, base64_data: base64Data });
	},

	getPluginAssetUrl: async (pluginId: string, fileName: string): Promise<string> => {
		const { convertFileSrc } = await import('@tauri-apps/api/core');
		const pluginsDir = (await invoke('get_plugins_dir')) as string;
		return convertFileSrc(pluginsDir + '/' + pluginId + '/' + fileName);
	},

	writeGlobalCookieFile: async (content: string): Promise<void> => {
		return await invoke('write_cookie_file', { content });
	},

	startLocalServer: async (port: number, onMessage: (msg: string) => void): Promise<void> => {
		const { listen } = await import('@tauri-apps/api/event');

		// Prevent multiple Rust threads during SvelteKit HMR
		const globalKey = `__atacamaServerStarted_${port}`;
		if (!(window as any)[globalKey]) {
			(window as any)[globalKey] = true;
			try {
				await invoke('start_plugin_server', { port });
			} catch (e) {
				console.warn(`Local server on port ${port} might already be running.`, e);
			}
		}

		await listen('plugin-server-request', (event: any) => {
			if (event.payload) {
				onMessage(event.payload);
			}
		});
	},

	// Task Management & Orchestration
	waitForTask: (gid: string): Promise<any> => {
		return new Promise((resolve) => {
			const checkInterval = setInterval(async () => {
				try {
					const { tellStatus } = await import('../services/aria2');
					const status = await tellStatus(gid);
					if (
						status.status === 'complete' ||
						status.status === 'error' ||
						status.status === 'removed'
					) {
						clearInterval(checkInterval);
						resolve(status);
					}
				} catch (e) {
					// Fallback: check finishedTasks if RPC fails
					const finishedTask = appState.finishedTasks.find((t) => t.gid === gid);
					if (finishedTask) {
						clearInterval(checkInterval);
						resolve(finishedTask);
					}
				}
			}, 1500);
		});
	},

	addPostProcessingTask: (task: any) => {
		appState.postProcessingTasks.unshift(task);
	},

	updatePostProcessingTask: (gid: string, updateFn: (task: any) => void) => {
		const idx = appState.postProcessingTasks.findIndex((t) => t.gid === gid);
		if (idx !== -1) {
			updateFn(appState.postProcessingTasks[idx]);
		}
	},

	removePostProcessingTask: (gid: string) => {
		appState.postProcessingTasks = appState.postProcessingTasks.filter((t) => t.gid !== gid);
	},

	addFinishedTask: (task: any) => {
		// Check if already exists to prevent duplicate UI rendering
		const customTask = { ...task, isCustom: true, timestamp: Date.now() };

		if (!appState.finishedTasks.find((t) => t.id === task.id)) {
			appState.finishedTasks.unshift(customTask);
		}

		try {
			const stored = JSON.parse(localStorage.getItem('atacama_custom_finished_tasks') || '[]');
			if (!stored.find((t: any) => t.id === task.id)) {
				stored.unshift(customTask);
				localStorage.setItem('atacama_custom_finished_tasks', JSON.stringify(stored));
			}
		} catch (e) {
			console.error('Failed to save custom finished task', e);
		}
	},

	invoke: async (cmd: string, args?: any) => {
		console.warn(
			'Direct Tauri invoke from plugins is restricted for security. Please use predefined API methods.'
		);
		return null;
	}
};
