import { stateApi } from './state';
import { servicesApi } from './services';
import { eventsApi } from './events';
import { systemApi } from './system';
import { uiApi } from './ui';
import { themeApi } from './theme';
export * from './types';

// Global API Initialization for the Atacama Plugin Architecture
export function initPluginAPI() {
	if (typeof window !== 'undefined') {
		// Expose all secure API modules directly to the browser window context
		window.AtacamaAPI = {
			state: stateApi,
			services: servicesApi,
			events: eventsApi,
			system: systemApi,
			ui: uiApi,
			theme: themeApi
		};

		// Initialize OS-level deep link listener for protocol handling (e.g., atacama://)
		(async () => {
			try {
				const { onOpenUrl } = await import('@tauri-apps/plugin-deep-link');
				await onOpenUrl((urls) => {
					urls.forEach((url) => {
						console.log('Deep link received:', url);
						if (window.AtacamaAPI && window.AtacamaAPI.events) {
							window.AtacamaAPI.events.emit('deep_link', url);
						}
					});
				});
			} catch (e) {
				console.warn('Failed to initialize deep-link listener:', e);
			}
		})();
	}
}
