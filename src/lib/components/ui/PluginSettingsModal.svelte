<script lang="ts">
	import { appState } from '$lib/state/appState.svelte';

	function injectHtml(node: HTMLDivElement, htmlString: string) {
		if (!htmlString) return;
		node.innerHTML = htmlString;

		const scripts = node.querySelectorAll('script');
		scripts.forEach((oldScript) => {
			const newScript = document.createElement('script');
			Array.from(oldScript.attributes).forEach((attr) =>
				newScript.setAttribute(attr.name, attr.value)
			);
			newScript.textContent = oldScript.textContent;
			oldScript.parentNode?.replaceChild(newScript, oldScript);
		});
	}

	function close() {
		if (window.AtacamaAPI && window.AtacamaAPI.ui && window.AtacamaAPI.ui._pluginSettingsCleanup) {
			try {
				window.AtacamaAPI.ui._pluginSettingsCleanup();
			} catch (e) {
				console.error('Plugin cleanup error:', e);
			}
			window.AtacamaAPI.ui._pluginSettingsCleanup = null;
		}

		appState.isPluginSettingsModalOpen = false;
		setTimeout(() => {
			appState.pluginSettingsHtml = '';
			appState.pluginSettingsId = '';
			appState.pluginSettingsTitle = '';
		}, 300);
	}
</script>

{#if appState.isPluginSettingsModalOpen}
	<!-- svelte-ignore a11y_click_events_have_key_events -->
	<!-- svelte-ignore a11y_no_static_element_interactions -->
	<div
		class="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-transparent p-4 backdrop-blur-sm transition-opacity sm:p-6"
	>
		<div
			class="atacama-glass relative flex h-[85vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl bg-surface-container-high/90 shadow-elevation-3 transition-all duration-300 ease-emphasized sm:h-[80vh]"
			onclick={(e) => e.stopPropagation()}
		>
			<div
				class="sticky top-0 z-10 flex items-center justify-between bg-surface-container-high/50 px-6 py-4"
			>
				<h2 class="text-xl font-semibold tracking-tight flex items-center gap-3 text-on-surface">
					{#if appState.pluginSettingsIcon}
						{#if appState.pluginSettingsIcon.endsWith('.svg')}
							<div
								class="h-6 w-6 rounded-sm bg-current"
								style="-webkit-mask-image: url('{appState.pluginSettingsIcon}'); -webkit-mask-size: contain; -webkit-mask-repeat: no-repeat; -webkit-mask-position: center; mask-image: url('{appState.pluginSettingsIcon}'); mask-size: contain; mask-repeat: no-repeat; mask-position: center;"
							></div>
						{:else}
							<img
								src={appState.pluginSettingsIcon}
								alt="Plugin Icon"
								class="h-6 w-6 rounded-sm object-contain"
							/>
						{/if}
					{:else}
						<span
							class="text-[10px] font-medium rounded-md bg-primary-container px-1.5 py-0.5 font-bold text-on-primary-container"
							>EXT</span
						>
					{/if}
					{appState.pluginSettingsTitle || 'Plugin Settings'}
				</h2>
				<button
					type="button"
					class="state-layer atacama-icon-btn-morph flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-on-surface-variant outline-none"
					onclick={close}
					title="Close"
				>
					<span class="text-sm font-medium font-bold">✕</span>
				</button>
			</div>

			<!-- Dynamic Plugin Settings Container -->
			<div class="relative w-full flex-1 overflow-hidden">
				{#if appState.pluginSettingsHtml}
					<div
						use:injectHtml={appState.pluginSettingsHtml}
						class="absolute inset-0 h-full w-full"
					></div>
				{:else}
					<div class="absolute inset-0 flex items-center justify-center">
						<div
							class="h-10 w-10 animate-spin rounded-full border-4 border-outline-variant border-t-primary"
						></div>
					</div>
				{/if}
			</div>
		</div>
	</div>
{/if}
