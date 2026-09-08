<script lang="ts">
	import CustomNumberInput from '$lib/components/ui/CustomNumberInput.svelte';

	let {
		advDir = $bindable(),
		advOut = $bindable(),
		advSplit = $bindable(),
		advMaxConnections = $bindable(),
		advAllProxy = $bindable(),
		advDiskCache = $bindable(),
		advHttpUser = $bindable(),
		advHttpPasswd = $bindable(),
		advHeaders = $bindable(),
		advUserAgent = $bindable(),
		advCookiePath = $bindable(),
		advBtTracker = $bindable(),
		handleSelectDirectory,
		handleImportCookie
	} = $props<any>();
</script>

<div class="flex flex-col gap-4">
	<div class="flex flex-col gap-2">
		<label for="advDir" class="text-sm font-medium text-on-surface">Download directory</label>
		<div class="flex flex-col gap-2 sm:flex-row">
			<input
				id="advDir"
				type="text"
				bind:value={advDir}
				placeholder="Global default"
				class="w-full rounded-lg border border-outline bg-surface px-4 py-3 text-sm text-on-surface transition-colors outline-none focus:border-primary focus:ring-1 focus:ring-primary"
			/>
			<button
				type="button"
				onclick={handleSelectDirectory}
				class="state-layer atacama-shape-morph text-sm font-medium shrink-0 cursor-pointer rounded-full bg-surface-container-high px-6 py-2.5 text-on-surface outline-none hover:bg-surface-container-highest"
			>
				Browse
			</button>
		</div>
	</div>

	<div class="flex flex-col gap-2">
		<label for="advOut" class="text-sm font-medium text-on-surface">Save as (filename)</label>
		<input
			id="advOut"
			type="text"
			bind:value={advOut}
			placeholder="e.g. custom_name.zip"
			class="w-full rounded-lg border border-outline bg-surface px-4 py-3 text-sm text-on-surface transition-colors outline-none focus:border-primary focus:ring-1 focus:ring-primary"
		/>
	</div>

	<div class="grid grid-cols-2 gap-4">
		<div class="flex flex-col gap-2">
			<label for="advMaxConnections" class="text-sm font-medium text-on-surface"
				>Max connections / server</label
			>
			<CustomNumberInput
				id="advMaxConnections"
				bind:value={advMaxConnections}
				placeholder="Global default"
				min={1}
				max={16}
			/>
		</div>
		<div class="flex flex-col gap-2">
			<label for="advSplit" class="text-sm font-medium text-on-surface"
				>Split (Connections / file)</label
			>
			<CustomNumberInput id="advSplit" bind:value={advSplit} placeholder="Global default" min={1} />
		</div>
	</div>

	<div class="grid grid-cols-2 gap-4">
		<div class="flex flex-col gap-2">
			<label for="advProxy" class="text-sm font-medium text-on-surface">Proxy (all-proxy)</label>
			<input
				id="advProxy"
				type="text"
				bind:value={advAllProxy}
				placeholder="e.g. http://127.0.0.1:8080"
				class="w-full rounded-lg border border-outline bg-surface px-4 py-3 text-sm text-on-surface transition-colors outline-none focus:border-primary focus:ring-1 focus:ring-primary"
			/>
		</div>
		<div class="flex flex-col gap-2">
			<label for="advDiskCache" class="text-sm font-medium text-on-surface">Disk cache</label>
			<input
				id="advDiskCache"
				type="text"
				bind:value={advDiskCache}
				placeholder="e.g. 64M"
				class="w-full rounded-lg border border-outline bg-surface px-4 py-3 text-sm text-on-surface transition-colors outline-none focus:border-primary focus:ring-1 focus:ring-primary"
			/>
		</div>
	</div>

	<label class="flex flex-col gap-2">
		<span class="text-sm font-medium text-on-surface">Custom trackers (bt-tracker)</span>
		<textarea
			class="min-h-[80px] w-full resize-y rounded-lg border border-outline bg-surface px-4 py-3 text-sm text-on-surface transition-colors outline-none focus:border-primary focus:ring-1 focus:ring-primary"
			placeholder="udp://tracker.opentrackr.org:1337/announce, ..."
			bind:value={advBtTracker}></textarea>
		<p class="-mt-1 text-[11px] text-on-surface-variant">Comma separated list of tracker URLs.</p>
	</label>

	<div class="grid grid-cols-2 gap-4">
		<div class="flex flex-col gap-2">
			<label for="advUser" class="text-sm font-medium text-on-surface">HTTP user</label>
			<input
				id="advUser"
				type="text"
				bind:value={advHttpUser}
				class="w-full rounded-lg border border-outline bg-surface px-4 py-3 text-sm text-on-surface transition-colors outline-none focus:border-primary focus:ring-1 focus:ring-primary"
			/>
		</div>
		<div class="flex flex-col gap-2">
			<label for="advPass" class="text-sm font-medium text-on-surface">HTTP password</label>
			<input
				id="advPass"
				type="password"
				bind:value={advHttpPasswd}
				class="w-full rounded-lg border border-outline bg-surface px-4 py-3 text-sm text-on-surface transition-colors outline-none focus:border-primary focus:ring-1 focus:ring-primary"
			/>
		</div>
	</div>

	<div class="flex flex-col gap-2">
		<label for="advHeaders" class="text-sm font-medium text-on-surface"
			>Custom headers (One per line)</label
		>
		<textarea
			id="advHeaders"
			bind:value={advHeaders}
			placeholder="Accept: text/html&#10;X-Custom: value"
			class="min-h-[80px] w-full resize-y rounded-lg border border-outline bg-surface px-4 py-3 text-sm text-on-surface transition-colors outline-none focus:border-primary focus:ring-1 focus:ring-primary"
		></textarea>
	</div>

	<div class="flex flex-col gap-2">
		<label for="advUserAgent" class="text-sm font-medium text-on-surface">User agent</label>
		<input
			id="advUserAgent"
			type="text"
			bind:value={advUserAgent}
			placeholder="Custom User-Agent string"
			class="w-full rounded-lg border border-outline bg-surface px-4 py-3 text-sm text-on-surface transition-colors outline-none focus:border-primary focus:ring-1 focus:ring-primary"
		/>
	</div>

	<div class="mt-1 flex flex-col gap-2 border-t border-outline-variant pt-3">
		<div class="flex items-center justify-between">
			<span class="text-sm font-medium text-on-surface">Session cookie file</span>
			<button
				type="button"
				onclick={handleImportCookie}
				class="state-layer atacama-shape-morph text-xs font-medium cursor-pointer rounded-full bg-surface-container-high px-4 py-2 text-on-surface outline-none hover:bg-surface-container-highest"
			>
				Import cookies.txt
			</button>
		</div>
		{#if advCookiePath}
			<div
				class="flex items-center justify-between rounded-lg border border-primary-container bg-primary-container/30 p-2"
			>
				<p class="text-xs break-all text-primary">
					<i class="fa-solid fa-check-circle mr-1"></i> Isolated session cookie loaded
				</p>
				<button
					type="button"
					class="flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-primary transition-colors hover:bg-primary-container hover:text-on-primary-container"
					onclick={() => {
						advCookiePath = '';
					}}
					aria-label="Remove cookie file"
					title="Remove cookie file"
				>
					<i class="fa-solid fa-times text-xs"></i>
				</button>
			</div>
		{/if}
	</div>
</div>
