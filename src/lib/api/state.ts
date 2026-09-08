import { appState } from '../state/appState.svelte';

// Provides safe, read-only getters to access Atacama's global application state.
export const stateApi = {
	get activeTasks() {
		return appState.activeTasks;
	},
	get waitingTasks() {
		return appState.waitingTasks;
	},
	get finishedTasks() {
		return appState.finishedTasks;
	},
	get isConnected() {
		return appState.isConnected;
	}
};
