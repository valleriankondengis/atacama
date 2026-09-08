<script lang="ts">
	import { open } from '@tauri-apps/plugin-dialog';
	import {
		getGlobalOption,
		changeGlobalOption,
		readAria2Conf,
		saveAria2Conf,
		getDefaultConf,
		importCookieFile,
		deleteCookieFile,
		getCookiePath
	} from '$lib/services/aria2';
	import { onMount } from 'svelte';
	import { appState } from '$lib/state/appState.svelte';
	import CustomDropdown from '$lib/components/ui/CustomDropdown.svelte';
	import CustomNumberInput from '$lib/components/ui/CustomNumberInput.svelte';
	import { invoke, convertFileSrc } from '@tauri-apps/api/core';

	import GeneralTab from './tabs/GeneralTab.svelte';
	import ConnectionTab from './tabs/ConnectionTab.svelte';
	import TorrentTab from './tabs/TorrentTab.svelte';
	import AdvancedTab from './tabs/AdvancedTab.svelte';
	import PluginsTab from './tabs/PluginsTab.svelte';

	let plugins = $state<any[]>([]);
	let isCookieManagedByPlugin = $state(false);

	async function loadPlugins() {
		try {
			plugins = await invoke('list_plugins');

			let cookieManaged = false;
			for (const plugin of plugins) {
				if (plugin.enabled && plugin.path) {
					try {
						const bytes = (await invoke('read_file_bytes', {
							path: plugin.path + '/index.js'
						})) as number[];
						const code = new TextDecoder().decode(new Uint8Array(bytes));
						if (code.includes('writeGlobalCookieFile')) {
							cookieManaged = true;
							break;
						}
					} catch (e) {}
				}
			}
			isCookieManagedByPlugin = cookieManaged;
		} catch (e) {
			console.error('Failed to load plugins:', e);
		}
	}

	async function importPlugin() {
		try {
			const confirmed = await window.AtacamaAPI.ui.showConfirmDialog(
				'Security Warning',
				'Adding a 3rd party Plugin can cause vulnerability to malware or privacy data leaks. Make sure you trust the plugin developer before installing.'
			);

			if (!confirmed) return;

			const selected = await open({
				directory: true,
				multiple: false,
				title: 'Select Plugin Folder'
			});
			if (selected && typeof selected === 'string') {
				await invoke('import_plugin', { sourcePath: selected });
				await loadPlugins();
			}
		} catch (e) {
			console.error('Failed to import plugin:', e);
		}
	}

	async function deletePlugin(id: string) {
		if (confirm('Are you sure you want to delete this plugin?')) {
			try {
				await invoke('delete_plugin', { id });
				await loadPlugins();
			} catch (e) {
				console.error('Failed to delete plugin:', e);
			}
		}
	}

	async function togglePlugin(id: string, isEnabled: boolean) {
		try {
			await invoke('toggle_plugin_state', { id, isEnabled: isEnabled });
			await loadPlugins();
		} catch (e) {
			console.error('Failed to toggle plugin state:', e);
		}
	}

	let config = $state({
		// General
		dir: '',
		'max-concurrent-downloads': '5',
		'disk-cache': '64M',
		'file-allocation': 'none',
		continue: 'true',

		// Connection
		'max-connection-per-server': '16',
		split: '16',
		'min-split-size': '20M',
		'max-overall-download-limit': '0',
		'max-overall-upload-limit': '0',

		// Torrent
		'enable-dht': 'true',
		'enable-dht6': 'true',
		'enable-peer-exchange': 'true',
		'bt-enable-lpd': 'true',
		'bt-require-crypto': 'false',
		'seed-ratio': '0.0',
		'listen-port': '6881-6999',
		'dht-listen-port': '6881-6999',
		'bt-tracker': '',

		// Advanced
		'user-agent': '',
		'all-proxy': '',
		'http-proxy': '',
		'https-proxy': '',
		'ftp-proxy': '',
		'http-user': '',
		'http-passwd': '',
		header: '',
		'load-cookies': '',
		'save-cookies': '',
		'disable-ipv6': 'false',
		'async-dns': 'true',
		'check-certificate': 'false',
		'rpc-listen-port': '6800'
	});

	let DEFAULT_SETTINGS: Record<string, string> = $state({});

	type ConfigKey = keyof typeof config;

	let isSaving = $state(false);
	let activeTab = $state<'general' | 'connection' | 'torrent' | 'advanced' | 'plugins'>('general');

	const tabs = [
		{ id: 'general', label: 'General' },
		{ id: 'connection', label: 'Connection' },
		{ id: 'torrent', label: 'Torrent' },
		{ id: 'advanced', label: 'Advanced' },
		{ id: 'plugins', label: 'Plugins' }
	] as const;

	onMount(async () => {
		loadPlugins();
		DEFAULT_SETTINGS = await getDefaultConf();
	});

	let configLoaded = false;
	$effect(() => {
		if (appState.isConnected && !configLoaded) {
			configLoaded = true;
			(async () => {
				try {
					// Read full static configuration from disk first
					const confString = await readAria2Conf();
					if (confString) {
						const lines = confString.split('\n');
						let headers: string[] = [];
						for (const line of lines) {
							const [key, ...valueParts] = line.split('=');
							if (key && valueParts.length > 0) {
								const value = valueParts.join('=');
								if (key.trim() === 'header') {
									headers.push(value.trim());
								} else if (key in config) {
									(config as any)[key] = value.trim();
								}
							}
						}
						if (headers.length > 0) {
							config['header'] = headers.join('\n');
						}
					}

					// Merge live dynamic options
					const options = await getGlobalOption();
					// Merge options, keeping our defaults if not provided by aria2
					for (const key in config) {
						// Exclude header from dynamic options due to formatting inconsistencies
						if (key !== 'header' && options[key] !== undefined) {
							(config as any)[key] = options[key];
						}
					}
				} catch (error) {
					console.error('Failed to fetch configuration:', error);
					configLoaded = false;
				}
			})();
		}
	});

	async function handleBrowse() {
		try {
			const selected = await open({
				directory: true,
				multiple: false,
				title: 'Select Default Download Directory'
			});

			if (selected) {
				config.dir = typeof selected === 'string' ? selected : selected[0];
			}
		} catch (err) {
			console.error('Dialog error:', err);
			alert('Failed to open folder selector.');
		}
	}

	async function handleSave() {
		isSaving = true;
		try {
			// First read the current configuration to preserve hidden/dynamic settings like dht-file-path and enable-rpc
			const currentConfString = await readAria2Conf();
			const confMap = new Map<string, string>();

			if (currentConfString) {
				const lines = currentConfString.split('\n');
				for (const line of lines) {
					const [key, ...valueParts] = line.split('=');
					if (key && key.trim() && key.trim() !== 'header' && valueParts.length > 0) {
						confMap.set(key.trim(), valueParts.join('=').trim());
					}
				}
			}

			// Ensure essential RPC options and defaults are present
			for (const [key, defaultValue] of Object.entries(DEFAULT_SETTINGS)) {
				if (!confMap.has(key) || !confMap.get(key)?.trim()) {
					if (defaultValue !== '') {
						confMap.set(key, defaultValue);
					}
				}
			}

			// Merge UI configuration with default settings map
			const optionsToSave: Record<string, string> = {};
			for (const [key, value] of Object.entries(config)) {
				if (key === 'header') continue; // Handled separately
				let finalValue = String(value).trim();
				// If user emptied it and a default exists, revert to default
				if (!finalValue && DEFAULT_SETTINGS[key] && DEFAULT_SETTINGS[key] !== '') {
					finalValue = DEFAULT_SETTINGS[key];
					(config as any)[key] = finalValue; // Sync UI state with applied default value
				}
				optionsToSave[key] = finalValue;
				confMap.set(key, finalValue);
			}

			// Construct final configuration payload
			let confString = '';
			for (const [key, value] of confMap.entries()) {
				confString += `${key}=${value}\n`;
			}

			// Append multi-line HTTP headers
			if (config.header && config.header.trim()) {
				const headers = config.header
					.split('\n')
					.map((h) => h.trim())
					.filter((h) => h);
				for (const h of headers) {
					confString += `header=${h}\n`;
				}
			}

			// Persist configuration to disk and restart background engine
			await saveAria2Conf(confString);

			// Apply options dynamically via RPC if engine is active
			if (appState.isConnected) {
				await changeGlobalOption(optionsToSave).catch(() => {});
			}

			// Delay UI reload to provide visual save confirmation
			setTimeout(() => {
				window.location.reload();
			}, 300);
		} catch (error) {
			console.error('Failed to save settings:', error);
			alert('Failed to save settings. Check console for details.');
			isSaving = false;
		}
	}

	async function openPluginDirectory() {
		try {
			const pluginsDir = await invoke('get_plugins_dir');
			if (pluginsDir) {
				await invoke('open_file_directory', {
					filePath: pluginsDir as string,
					fallbackDir: pluginsDir as string
				});
			}
		} catch (e) {
			console.error('Failed to open plugin directory:', e);
		}
	}

	async function handleImportCookieFile() {
		try {
			const selected = await open({
				directory: false,
				multiple: false,
				filters: [{ name: 'Text', extensions: ['txt'] }],
				title: 'Select Cookies.txt File'
			});

			if (selected) {
				const path = typeof selected === 'string' ? selected : selected[0];
				const destPath = await importCookieFile(path);
				config['load-cookies'] = destPath;
				config['save-cookies'] = destPath;
				alert(
					'Cookies successfully imported and isolated to secure app data. Remember to click "Save settings".'
				);
			}
		} catch (err) {
			console.error('Cookie import error:', err);
			alert('Failed to import cookies.');
		}
	}

	async function handleDeleteCookieFile() {
		if (!confirm('Are you sure you want to permanently delete the isolated cookies.txt data?'))
			return;
		try {
			await deleteCookieFile();
			config['load-cookies'] = '';
			config['save-cookies'] = '';
			alert('Isolated cookies deleted. Remember to click "Save settings".');
		} catch (err) {
			console.error('Cookie delete error:', err);
			alert('Failed to delete cookies.');
		}
	}

	async function handleOpenCookieDirectory() {
		try {
			const path = await getCookiePath();
			if (path) {
				// Extract parent directory from absolute file path
				const dir = path.substring(0, Math.max(path.lastIndexOf('\\'), path.lastIndexOf('/')));
				await invoke('open_file_directory', {
					filePath: path,
					fallbackDir: dir || path
				});
			}
		} catch (e) {
			console.error('Failed to open cookie directory:', e);
		}
	}
</script>

{#snippet textInput(
	key: ConfigKey,
	label: string,
	type: 'text' | 'number' | 'password' = 'text',
	placeholder: string = ''
)}
	<div class="flex flex-col gap-2">
		<label for={key} class="text-xs font-medium text-on-surface">{label}</label>
		{#if type === 'number'}
			<CustomNumberInput id={key} bind:value={config[key]} {placeholder} min={0} />
		{:else}
			<input
				id={key}
				type="text"
				bind:value={config[key]}
				{placeholder}
				class="text-base w-full rounded-md border border-outline bg-surface px-4 py-3 text-on-surface transition-colors outline-none focus:border-primary focus:ring-1 focus:ring-primary"
			/>
		{/if}
	</div>
{/snippet}

{#snippet toggleInput(key: ConfigKey, label: string)}
	<div
		class="flex items-center justify-between gap-4 rounded-md border border-outline-variant bg-surface p-4 transition-colors"
	>
		<label for={key} class="text-sm font-semibold tracking-tight text-on-surface">{label}</label>
		<button
			id={key}
			type="button"
			role="switch"
			aria-checked={config[key] === 'true'}
			onclick={() => (config[key] = config[key] === 'true' ? 'false' : 'true')}
			class="relative inline-flex h-8 w-14 shrink-0 cursor-pointer items-center rounded-full border-2 transition-colors duration-200 ease-in-out focus:outline-none {config[
				key
			] === 'true'
				? 'border-primary bg-primary'
				: 'border-outline bg-surface-container-highest'}"
		>
			<span class="sr-only">Toggle {label}</span>
			<span
				class="inline-block h-6 w-6 transform rounded-full ring-0 transition-transform duration-200 ease-in-out {config[
					key
				] === 'true'
					? 'translate-x-6 bg-on-primary'
					: 'translate-x-1 bg-outline'}"
			></span>
		</button>
	</div>
{/snippet}

<svelte:head>
	<title>Settings</title>
</svelte:head>

<div class="z-0 flex flex-col gap-6">
	<header class="flex min-h-[40px] shrink-0 flex-wrap items-center justify-between gap-4">
		<div class="flex flex-wrap items-center gap-4">
			<h1 class="text-2xl font-semibold tracking-tight text-on-surface transition-colors duration-300">Settings</h1>

			{#if !appState.isConnected}
				<span
					class="cursor-help rounded-3xl bg-error-container px-3 py-1 text-xs font-semibold text-on-error-container transition-colors duration-300"
					title="aria2 Disconnected"
				>
					Offline
				</span>
			{:else}
				<span
					class="cursor-help rounded-3xl bg-tertiary-container px-3 py-1 text-xs font-semibold text-on-tertiary-container transition-colors duration-300"
					title="Connected with aria2"
				>
					Connected
				</span>
			{/if}
		</div>
		<button
			onclick={handleSave}
			disabled={isSaving}
			class="state-layer atacama-shape-morph text-sm font-medium cursor-pointer rounded-full bg-primary px-6 py-2.5 text-on-primary outline-none disabled:opacity-50"
		>
			{isSaving ? 'Saving...' : 'Save settings'}
		</button>
	</header>

	<div class="flex flex-col">
		<!-- Tabs Navigation -->
		<nav class="flex shrink-0 flex-wrap gap-2 border-b border-outline-variant pb-4">
			{#each tabs as tab}
				<button
					class="state-layer atacama-shape-morph text-xs font-medium cursor-pointer rounded-full px-4 py-2 whitespace-nowrap transition-colors outline-none {activeTab ===
					tab.id
						? 'bg-secondary-container text-on-secondary-container'
						: 'text-on-surface-variant'}"
					onclick={() => (activeTab = tab.id)}
				>
					{tab.label}
				</button>
			{/each}
		</nav>

		<!-- Tab Content Container -->
		<div class="pt-6 pb-8">
			<div
				class="atacama-glass-subtle flex w-full flex-col gap-8 rounded-xl bg-surface-container-low/70 p-8 shadow-elevation-1"
			>
				{#if activeTab === 'general'}
					<GeneralTab bind:config {textInput} {toggleInput} {handleBrowse} />
				{/if}

				{#if activeTab === 'connection'}
					<ConnectionTab bind:config {textInput} />
				{/if}

				{#if activeTab === 'torrent'}
					<TorrentTab bind:config {textInput} {toggleInput} />
				{/if}

				{#if activeTab === 'advanced'}
					<AdvancedTab
						bind:config
						{textInput}
						{toggleInput}
						{isCookieManagedByPlugin}
						{handleImportCookieFile}
						{handleDeleteCookieFile}
						{handleOpenCookieDirectory}
					/>
				{/if}

				{#if activeTab === 'plugins'}
					<PluginsTab
						{plugins}
						{openPluginDirectory}
						{importPlugin}
						{deletePlugin}
						{togglePlugin}
						{convertFileSrc}
					/>
				{/if}
			</div>
		</div>
	</div>
</div>
