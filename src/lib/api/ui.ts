import { appState } from '../state/appState.svelte';
import { mount, unmount } from 'svelte';
import CustomDropdown from '../components/ui/CustomDropdown.svelte';
import CustomNumberInput from '../components/ui/CustomNumberInput.svelte';

// Allows plugins to inject custom Svelte components, full pages, or intercept URLs.
export const uiApi = {
	// Internal registries for UI injections
	_slots: {} as Record<string, Function[]>,
	_urlInterceptors: [] as { regex: RegExp; handler: Function }[],

	// Injects content into predefined application layout slots (e.g., sidebar_bottom)
	registerHook: (slotName: string, renderCallback: Function) => {
		if (!window.AtacamaAPI.ui._slots[slotName]) {
			window.AtacamaAPI.ui._slots[slotName] = [];
		}
		window.AtacamaAPI.ui._slots[slotName].push(renderCallback);
	},

	getHooks: (slotName: string) => {
		return window.AtacamaAPI.ui._slots[slotName] || [];
	},

	// Icon Utilities
	createSvgMaskHtml: (iconUrl: string, classes: string = 'w-6 h-6') => {
		return `<div class="bg-current ${classes}" style="-webkit-mask-image: url('${iconUrl}'); -webkit-mask-size: contain; -webkit-mask-repeat: no-repeat; -webkit-mask-position: center; mask-image: url('${iconUrl}'); mask-size: contain; mask-repeat: no-repeat; mask-position: center;"></div>`;
	},

	createIconHtml: (iconUrlOrClass: string, classes: string = 'w-6 h-6') => {
		if (iconUrlOrClass.endsWith('.svg')) {
			return window.AtacamaAPI.ui.createSvgMaskHtml(iconUrlOrClass, classes);
		} else if (iconUrlOrClass.includes('.') || iconUrlOrClass.includes('/')) {
			return `<img src="${iconUrlOrClass}" class="object-contain rounded-sm ${classes}" alt="icon" />`;
		} else {
			return `<i class="${iconUrlOrClass} ${classes}"></i>`;
		}
	},

	// Registers a full-page custom dashboard view mapped to /plugin/[id]
	registerPageView: async (
		pluginId: string,
		iconClass: string,
		tooltip: string,
		html: string,
		options?: { onMount?: (container: HTMLElement) => void; onUnmount?: () => void }
	) => {
		let finalHtml = html;
		try {
			const styleUrl = await window.AtacamaAPI.system.getPluginAssetUrl(pluginId, 'style.css');
			finalHtml = `<link rel="stylesheet" href="${styleUrl}?t=${Date.now()}">\n` + html;
		} catch (e) {
			console.warn(`Failed to append style.css for page ${pluginId}`, e);
		}

		const existing = appState.pluginPages.find((p) => p.id === pluginId);
		if (!existing) {
			appState.pluginPages.push({
				id: pluginId,
				iconClass,
				tooltip,
				html: finalHtml,
				onMount: options?.onMount,
				onUnmount: options?.onUnmount
			});
		} else {
			existing.html = finalHtml;
			existing.iconClass = iconClass;
			existing.tooltip = tooltip;
			existing.onMount = options?.onMount;
			existing.onUnmount = options?.onUnmount;
		}
	},

	// Registers a global URL interceptor to hijack clipboard or user-pasted URLs
	registerUrlInterceptor: (regex: RegExp, handler: Function) => {
		window.AtacamaAPI.ui._urlInterceptors.push({ regex, handler });
	},

	interceptUrl: (url: string): boolean => {
		for (const interceptor of window.AtacamaAPI.ui._urlInterceptors) {
			if (interceptor.regex.test(url)) {
				interceptor.handler(url);
				return true;
			}
		}
		return false;
	},

	// Application Dialogs & Modals
	openAddModal: (url?: string) => {
		if (url) {
			appState.addModalUrl = url;
		}
		appState.isAddModalOpen = true;
	},

	showConfirmDialog: (title: string, message: string): Promise<boolean> => {
		return new Promise((resolve) => {
			appState.confirmDialog = {
				title,
				message,
				onConfirm: () => {
					appState.confirmDialog = null;
					resolve(true);
				},
				onCancel: () => {
					appState.confirmDialog = null;
					resolve(false);
				}
			};
		});
	},

	// Cleanup handlers for complex DOM destruction
	_pluginSettingsCleanup: null as Function | null,
	onClosePluginSettings: (cleanupFn: Function) => {
		window.AtacamaAPI.ui._pluginSettingsCleanup = cleanupFn;
	},

	// Native Component Instantiation APIs
	createCustomDropdown: (
		targetEl: HTMLElement,
		options: { value: string; label: string }[],
		initialValue: string,
		onChange?: (val: string) => void
	) => {
		let comp: any;
		const mountSelect = (opts: any[], val: string) => {
			targetEl.innerHTML = ''; // Clear previous elements
			comp = mount(CustomDropdown, {
				target: targetEl,
				props: {
					options: opts,
					value: val,
					onchange: onChange
				}
			});
		};

		mountSelect(options, initialValue);

		return {
			update: (newOptions: { value: string; label: string }[], newValue: string) => {
				if (comp) {
					unmount(comp);
					mountSelect(newOptions, newValue);
				} else {
					mountSelect(newOptions, newValue);
				}
			},
			destroy: () => {
				if (comp) {
					unmount(comp);
					targetEl.innerHTML = '';
				}
			}
		};
	},

	createCustomNumberInput: (
		targetEl: HTMLElement,
		initialValue: string | number,
		options?: { min?: number | string; max?: number | string; placeholder?: string; id?: string },
		onChange?: (val: string | number) => void
	) => {
		let comp: any;
		const mountInput = (val: string | number) => {
			targetEl.innerHTML = ''; // Clear previous elements
			comp = mount(CustomNumberInput, {
				target: targetEl,
				props: {
					value: val,
					min: options?.min,
					max: options?.max,
					placeholder: options?.placeholder,
					id: options?.id,
					onchange: onChange
				}
			});
		};

		mountInput(initialValue);

		return {
			update: (newValue: string | number) => {
				if (comp) {
					unmount(comp);
					mountInput(newValue);
				} else {
					mountInput(newValue);
				}
			},
			destroy: () => {
				if (comp) {
					unmount(comp);
					targetEl.innerHTML = '';
				}
			}
		};
	}
};
