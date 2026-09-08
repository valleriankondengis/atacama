<script lang="ts">
	import { page } from '$app/stores';
	import { appState } from '$lib/state/appState.svelte';

	let pluginId = $derived($page.params.id);
	let pluginPage = $derived(appState.pluginPages.find((p) => p.id === pluginId));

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

		// Trigger onMount lifecycle hook
		if (pluginPage && pluginPage.onMount) {
			try {
				pluginPage.onMount(node);
			} catch (e) {
				console.error(`[Plugin API] Error in onMount for ${pluginId}:`, e);
			}
		}

		return {
			destroy() {
				// Trigger onUnmount lifecycle hook
				if (pluginPage && pluginPage.onUnmount) {
					try {
						pluginPage.onUnmount();
					} catch (e) {
						console.error(`[Plugin API] Error in onUnmount for ${pluginId}:`, e);
					}
				}
			}
		};
	}
</script>

<div class="relative flex h-full w-full flex-col">
	{#if pluginPage}
		<div use:injectHtml={pluginPage.html} class="relative h-full w-full"></div>
	{:else}
		<div class="flex h-full w-full items-center justify-center text-on-surface-variant">
			<div class="flex flex-col items-center gap-4">
				<i class="fa-solid fa-triangle-exclamation text-4xl text-on-surface-variant"></i>
				<p>Plugin page '{pluginId}' not found or not registered.</p>
			</div>
		</div>
	{/if}
</div>
