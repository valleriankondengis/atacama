<script lang="ts">
	import { open } from '@tauri-apps/plugin-dialog';
	import { importSessionCookie } from '$lib/services/aria2';
	import CustomNumberInput from '../../CustomNumberInput.svelte';

	let {
		task,
		editableOptions = $bindable(),
		isEditable,
		saveOptions,
		isSavingOptions,
		activeTab = $bindable()
	} = $props<any>();
</script>

<div class="flex flex-col gap-4">
	<div class="flex flex-col gap-4 pt-2">
		<label class="flex flex-col gap-2">
			<span class="text-sm font-medium text-on-surface">User agent</span>
			<input
				type="text"
				class="w-full rounded-lg border border-outline bg-surface px-4 py-3 text-sm text-on-surface transition-colors outline-none focus:border-primary focus:ring-1 focus:ring-primary"
				bind:value={editableOptions['user-agent']}
				disabled={!isEditable}
				placeholder="Not set"
			/>
		</label>

		<div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
			<label class="flex flex-col gap-2">
				<span class="text-sm font-medium text-on-surface">HTTP user</span>
				<input
					type="text"
					class="w-full rounded-lg border border-outline bg-surface px-4 py-3 text-sm text-on-surface transition-colors outline-none focus:border-primary focus:ring-1 focus:ring-primary"
					bind:value={editableOptions['http-user']}
					disabled={!isEditable}
					placeholder="Not set"
				/>
			</label>
			<label class="flex flex-col gap-2">
				<span class="text-sm font-medium text-on-surface">HTTP password</span>
				<input
					type="password"
					class="w-full rounded-lg border border-outline bg-surface px-4 py-3 text-sm text-on-surface transition-colors outline-none focus:border-primary focus:ring-1 focus:ring-primary"
					bind:value={editableOptions['http-passwd']}
					disabled={!isEditable}
					placeholder="Not set"
				/>
			</label>
		</div>

		<label class="flex flex-col gap-2">
			<span class="text-sm font-medium text-on-surface">Referer</span>
			<input
				type="text"
				class="w-full rounded-lg border border-outline bg-surface px-4 py-3 text-sm text-on-surface transition-colors outline-none focus:border-primary focus:ring-1 focus:ring-primary"
				bind:value={editableOptions['referer']}
				disabled={!isEditable}
				placeholder="Not set"
			/>
		</label>

		<label class="flex flex-col gap-2">
			<span class="text-sm font-medium text-on-surface">Download directory</span>
			<input
				type="text"
				class="w-full rounded-lg border border-outline bg-surface px-4 py-3 text-sm text-on-surface transition-colors outline-none focus:border-primary focus:ring-1 focus:ring-primary"
				bind:value={editableOptions['dir']}
				disabled={!isEditable}
				placeholder="Not set"
			/>
		</label>

		<div class="grid grid-cols-2 gap-4">
			<div class="flex flex-col gap-2">
				<span class="text-sm font-medium text-on-surface">Connections (split)</span>
				<div class="pointer-events-auto">
					<CustomNumberInput
						bind:value={editableOptions['split']}
						disabled={!isEditable}
						placeholder="Not set"
					/>
				</div>
			</div>
			<div class="flex flex-col gap-2">
				<span class="text-sm font-medium text-on-surface">Max conn / Server</span>
				<div class="pointer-events-auto">
					<CustomNumberInput
						bind:value={editableOptions['max-connection-per-server']}
						disabled={!isEditable}
						placeholder="Not set"
					/>
				</div>
			</div>
		</div>

		<label class="flex flex-col gap-2">
			<span class="text-sm font-medium text-on-surface">Disk cache</span>
			<input
				type="text"
				class="w-full rounded-lg border border-outline bg-surface px-4 py-3 text-sm text-on-surface transition-colors outline-none focus:border-primary focus:ring-1 focus:ring-primary"
				bind:value={editableOptions['disk-cache']}
				disabled={!isEditable}
				placeholder="Not set"
			/>
		</label>

		<label class="flex flex-col gap-2">
			<span class="text-sm font-medium text-on-surface">Proxy (all-proxy)</span>
			<input
				type="text"
				class="w-full rounded-lg border border-outline bg-surface px-4 py-3 text-sm text-on-surface transition-colors outline-none focus:border-primary focus:ring-1 focus:ring-primary"
				bind:value={editableOptions['all-proxy']}
				disabled={!isEditable}
				placeholder="None"
			/>
		</label>

		{#if task.isTorrent}
			<label class="flex flex-col gap-2">
				<span class="text-sm font-medium text-on-surface">Custom trackers (bt-tracker)</span>
				<p class="-mt-1 mb-1 text-[11px] text-on-surface-variant">
					Comma separated list of tracker URLs.
				</p>
				<textarea
					class="min-h-[80px] w-full resize-y rounded-lg border border-outline bg-surface px-4 py-3 text-sm text-on-surface transition-colors outline-none focus:border-primary focus:ring-1 focus:ring-primary"
					bind:value={editableOptions['bt-tracker']}
					disabled={!isEditable}
					placeholder="udp://tracker.opentrackr.org:1337/announce, ..."></textarea>
			</label>
		{/if}

		<div class="mt-1 flex flex-col gap-2 border-t border-outline-variant/50 pt-3">
			<div class="flex items-center justify-between">
				<span class="text-sm font-medium text-on-surface">Session cookie file</span>
				<button
					type="button"
					onclick={async () => {
						try {
							const selected = await open({
								directory: false,
								multiple: false,
								filters: [{ name: 'Text', extensions: ['txt'] }],
								title: 'Select Cookies.txt File'
							});
							if (selected) {
								const path = typeof selected === 'string' ? selected : selected[0];
								editableOptions['load-cookies'] = await importSessionCookie(path);
							}
						} catch (err) {
							console.error(err);
						}
					}}
					disabled={!isEditable}
					class="cursor-pointer rounded-lg bg-surface-variant/50 px-3 py-1.5 text-xs font-semibold text-on-surface transition-colors hover:bg-surface-variant disabled:opacity-50 dark:hover:bg-surface-variant"
				>
					Import cookies.txt
				</button>
			</div>
			{#if editableOptions['load-cookies']}
				<div
					class="flex items-center justify-between rounded-lg border border-primary-container bg-primary-container/30 p-2"
				>
					<p class="text-xs break-all text-primary">
						<i class="fa-solid fa-check-circle mr-1"></i> Isolated session cookie loaded
					</p>
					{#if isEditable}
						<button
							type="button"
							class="flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-primary transition-colors hover:bg-primary-container hover:text-on-primary-container"
							onclick={() => {
								editableOptions['load-cookies'] = '';
							}}
							aria-label="Remove cookie file"
							title="Remove cookie file"
						>
							<i class="fa-solid fa-times text-xs"></i>
						</button>
					{/if}
				</div>
			{/if}
		</div>
	</div>

	{#if isEditable}
		<div class="border-outline-variant/50/50 mt-4 flex shrink-0 justify-end gap-3 border-t pt-4">
			<button
				type="button"
				onclick={() => {
					activeTab = 'general';
				}}
				class="cursor-pointer rounded-2xl px-5 py-2.5 text-sm font-medium text-on-surface transition-colors hover:bg-surface-variant/50 dark:hover:bg-surface-container-highest"
				disabled={isSavingOptions}
			>
				Cancel
			</button>
			<button
				class="flex cursor-pointer items-center justify-center rounded-2xl bg-primary px-5 py-2.5 text-sm font-medium text-on-primary transition-colors hover:bg-primary/90 disabled:opacity-50"
				onclick={saveOptions}
				disabled={isSavingOptions}
			>
				{#if isSavingOptions}
					<i class="fa-solid fa-spinner fa-spin mr-2"></i> Processing...
				{:else}
					Apply changes
				{/if}
			</button>
		</div>
	{/if}
</div>
