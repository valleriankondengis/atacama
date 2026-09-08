/**
 * Torrent-specific utilities for Atacama.
 * Handles metadata resolution, magnet links, tracker injection, and seeding metrics.
 */

export function resolveTaskMetadata(task: any) {
	let filename = 'Unknown File';
	let sourceUrl = 'Unknown URL';
	let filePath = '';
	const dir = task.dir || '';

	let isMagnet = false;
	const isTorrent = !!task.bittorrent;

	if (task.bittorrent && task.bittorrent.info && task.bittorrent.info.name) {
		filename = task.bittorrent.info.name;
		filePath = dir ? `${dir}/${filename}` : filename;

		if (task.following || task.belongsTo) isMagnet = true;
		if (!isMagnet && task.infoHash && typeof window !== 'undefined') {
			if (localStorage.getItem('atacama_magnet_' + task.infoHash.toLowerCase())) {
				isMagnet = true;
			}
		}

		if (task.files && task.files[0] && task.files[0].uris && task.files[0].uris[0]) {
			sourceUrl = task.files[0].uris[0].uri;
		} else if (isMagnet) {
			sourceUrl = 'Magnet Link';
			if (task.infoHash && typeof window !== 'undefined') {
				const savedUrl = localStorage.getItem('atacama_magnet_url_' + task.infoHash.toLowerCase());
				if (savedUrl) {
					sourceUrl = savedUrl;
					// Inject trackers into bittorrent announceList for InfoCard
					try {
						const urlObj = new URL(savedUrl);
						const trackers = urlObj.searchParams.getAll('tr');
						if (trackers.length > 0) {
							task.bittorrent = task.bittorrent || {};
							task.bittorrent.announceList = task.bittorrent.announceList || [];
							const existingTrackers = new Set(task.bittorrent.announceList.flat());
							trackers.forEach((tr) => {
								const decoded = decodeURIComponent(tr);
								if (!existingTrackers.has(decoded)) {
									task.bittorrent.announceList.push([decoded]);
									existingTrackers.add(decoded);
								}
							});
						}
					} catch (e) {
						/* ignore parse error */
					}
				} else {
					sourceUrl = `magnet:?xt=urn:btih:${task.infoHash}`;
				}
			}
		} else {
			sourceUrl = 'Local Torrent File';
		}
	} else if (task.files && task.files[0]) {
		filePath = task.files[0].path || '';
		filename =
			filePath.substring(filePath.lastIndexOf('/') + 1) ||
			filePath.substring(filePath.lastIndexOf('\\') + 1) ||
			'Unknown File';

		if (task.files[0].uris && task.files[0].uris[0]) {
			sourceUrl = task.files[0].uris[0].uri;
			if (filename === 'Unknown File' || !filename) {
				filename = sourceUrl.substring(sourceUrl.lastIndexOf('/') + 1);
			}
		}
	}

	if (filename.startsWith('[METADATA]')) {
		try {
			if (sourceUrl.startsWith('magnet:')) {
				const urlObj = new URL(sourceUrl);
				const dn = urlObj.searchParams.get('dn');
				if (dn) {
					filename = `[METADATA] ${dn}`;
				}
			}
		} catch (e) {
			/* ignore */
		}
	}

	return { filename, sourceUrl, filePath, isMagnet, isTorrent };
}

export function getTaskStatus(task: any, total: number, completed: number) {
	let status =
		task.status === 'active' ? 'downloading' : task.status === 'paused' ? 'paused' : 'error';

	// Process seeding state natively
	if (task.status === 'active' && !!task.bittorrent && total > 0 && completed >= total) {
		status = 'seeding';
	}

	// For tellStopped processing
	if (task.status === 'complete' || task.status === 'error' || task.status === 'removed') {
		status = task.status === 'complete' ? 'completed' : 'error';
	}

	return status;
}

export function calculateShareRatio(uploadLength: number, completedLength: number): string {
	if (completedLength === 0) return '0.00';
	const ratio = uploadLength / completedLength;
	return ratio.toFixed(2);
}
