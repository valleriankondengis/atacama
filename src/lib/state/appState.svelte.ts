export const appState = $state({
	isAddModalOpen: false,
	addModalUrl: '',
	isConnected: false,
	activeTasks: [] as any[],
	waitingTasks: [] as any[],
	finishedTasks: [] as any[],
	isInfoCardOpen: false,
	selectedTaskGid: null as string | null,
	isTorrentModalOpen: false,
	torrentModalData: null as { gid: string; files: any[]; dir: string; bittorrent?: any } | null,
	postProcessingTasks: [] as any[],
	isPluginSettingsModalOpen: false,
	pluginSettingsHtml: '',
	pluginSettingsId: '',
	pluginSettingsTitle: '',
	pluginSettingsIcon: '',
	confirmDialog: null as {
		title: string;
		message: string;
		onConfirm: () => void;
		onCancel: () => void;
	} | null,
	pluginPages: [] as {
		id: string;
		iconClass: string;
		tooltip: string;
		html: string;
		onMount?: (container: HTMLElement) => void;
		onUnmount?: () => void;
	}[]
});
