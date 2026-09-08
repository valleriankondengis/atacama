import { addUri, pauseTask, resumeTask, forceRemove } from '../services/aria2';

// Exposes direct bindings to the internal Aria2 daemon for managing downloads.
export const servicesApi = {
	// Sends a URL to the Aria2 engine and returns the assigned task GID
	download: async (url: string, options?: any) => {
		try {
			const gid = await addUri([url], options);
			return gid;
		} catch (e) {
			console.error('Plugin API: failed to start download', e);
			return null;
		}
	},

	// Pauses an active task by its GID
	pause: pauseTask,

	// Resumes a paused task by its GID
	resume: resumeTask,

	// Force-removes a task and manages zero-footprint metadata persistence
	remove: forceRemove
};
