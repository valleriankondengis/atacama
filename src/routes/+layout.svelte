<script lang="ts">
	import './layout.css';
	import Sidebar from '$lib/components/sidebar/Sidebar.svelte';
	import AddModal from '$lib/components/sidebar/AddModal.svelte';
	import InfoCard from '$lib/components/ui/InfoCard.svelte';
	import TorrentModal from '$lib/components/sidebar/TorrentModal.svelte';
	import PluginSettingsModal from '$lib/components/ui/PluginSettingsModal.svelte';
	import ConfirmDialog from '$lib/components/ui/ConfirmDialog.svelte';
	import { invoke, convertFileSrc } from '@tauri-apps/api/core';
	import { onMount } from 'svelte';
	import { startConnectionMonitor } from '$lib/services/aria2';
	import { page } from '$app/stores';
	import { initPluginAPI } from '$lib/api';

	let { children } = $props();

	onMount(async () => {
		// Initialize global Plugin API subsystem
		initPluginAPI();

		startConnectionMonitor();

		try {
			const response = await invoke('start_aria2_engine');
			console.log('Rust Response:', response);
		} catch (error) {
			console.error('FATAL: Failed to start Aria2 engine via Rust:', error);
		}

		// Bootstrap enabled plugins
		try {
			const plugins: any[] = await invoke('list_plugins');
			for (const plugin of plugins) {
				if (plugin.enabled && plugin.path) {
					try {
						const scriptPath = `${plugin.path}/index.js`;
						// Load plugin script buffer via IPC
						const bytes: number[] = await invoke('read_file_bytes', { path: scriptPath });
						const code = new TextDecoder().decode(new Uint8Array(bytes));

						// Evaluate plugin script directly to integrate with the main thread
						const executePlugin = new Function(code);
						executePlugin();

						console.log(`[Plugin System] Loaded plugin: ${plugin.name}`);
					} catch (err) {
						alert(`Failed to load plugin script for ${plugin.name}: ` + err);
						console.error(`Failed to load plugin script for ${plugin.name}:`, err);
					}
				}
			}
		} catch (error) {
			console.error('Plugin loading error:', error);
		}
	});
</script>

<div class="flex h-screen w-full flex-col overflow-hidden">
	<div class="relative flex w-full flex-1 overflow-hidden">
		<Sidebar currentRoute={$page.url.pathname} />
		<main class="relative flex min-w-0 flex-1 flex-col overflow-y-auto">
			<div class="mx-auto w-full max-w-7xl p-4 sm:p-6">
				{@render children()}
			</div>
		</main>
	</div>
</div>

<AddModal />
<InfoCard />
<TorrentModal />
<PluginSettingsModal />
<ConfirmDialog />
