// Defines the strictly typed manifest configuration expected from third-party plugins.
export interface PluginManifest {
	id: string;
	name: string;
	version: string;
	author?: string;
	description?: string;
	enabled: boolean;
	path: string;
}

// Extends the global window interface to safely expose the Atacama API context.
declare global {
	interface Window {
		AtacamaAPI: any;
	}
}
