<script lang="ts">
	let {
		config = $bindable(),
		textInput,
		toggleInput,
		isCookieManagedByPlugin,
		handleImportCookieFile,
		handleDeleteCookieFile,
		handleOpenCookieDirectory
	} = $props<any>();
</script>

<div class="flex flex-col gap-8">
	<!-- Network & Proxy -->
	<div class="flex flex-col gap-6">
		<h3
			class="border-b border-outline-variant/50 pb-2 text-lg font-semibold tracking-tight text-on-surface"
		>
			Network & Proxy
		</h3>
		{@render textInput('all-proxy', 'Global proxy (e.g. http://127.0.0.1:8080)', 'text')}
		<div class="grid grid-cols-1 gap-6 sm:grid-cols-3">
			{@render textInput('http-proxy', 'HTTP proxy', 'text')}
			{@render textInput('https-proxy', 'HTTPS proxy', 'text')}
			{@render textInput('ftp-proxy', 'FTP proxy', 'text')}
		</div>
	</div>

	<!-- Authentication & Headers -->
	<div class="flex flex-col gap-6">
		<h3
			class="border-b border-outline-variant/50 pb-2 text-lg font-semibold tracking-tight text-on-surface"
		>
			Authentication & Headers
		</h3>
		<div class="grid grid-cols-1 gap-6 sm:grid-cols-2">
			{@render textInput('http-user', 'HTTP username', 'text')}
			{@render textInput('http-passwd', 'HTTP password', 'password')}
		</div>
		<div class="flex flex-col gap-2">
			<label for="header" class="text-sm font-medium text-on-surface"
				>Custom HTTP headers (one per line)</label
			>
			<textarea
				id="header"
				bind:value={config['header']}
				placeholder="Accept: text/html&#10;X-Custom: value"
				class="min-h-[80px] w-full resize-y rounded-lg border border-outline bg-surface px-4 py-3 text-sm text-on-surface transition-colors outline-none focus:border-primary focus:ring-1 focus:ring-primary"
			></textarea>
		</div>
	</div>

	<!-- Cookie Management -->
	<div class="flex flex-col gap-6">
		<h3
			class="border-b border-outline-variant/50 pb-2 text-lg font-semibold tracking-tight text-on-surface"
		>
			Cookie management
		</h3>

		{#if isCookieManagedByPlugin}
			<div class="rounded-2xl border border-tertiary-container bg-tertiary-container/30 p-4">
				<div class="flex items-start gap-3">
					<i class="fa-solid fa-triangle-exclamation mt-0.5 text-tertiary"></i>
					<div class="flex flex-col gap-1">
						<p class="text-sm font-semibold text-on-tertiary-container">
							Managed by 3rd party plugins
						</p>
						<p class="text-warning-700 text-xs leading-relaxed">
							Cookies are currently managed by a 3rd party plugin. Forcing an import or deleting
							cookies will override and break the plugin's cookie management system.
						</p>
					</div>
				</div>
			</div>
		{/if}

		<div class="flex flex-col gap-4">
			{#if config['load-cookies'] && config['load-cookies'].trim() !== ''}
				<div class="rounded-2xl border border-outline-variant/50 bg-surface-container-low/50 p-4">
					<p class="text-sm font-medium text-on-surface">Cookies file loaded</p>
					<p class="mt-1 text-xs break-all text-on-surface-variant">
						{config['load-cookies']}
					</p>
				</div>
			{:else}
				<p class="text-sm text-on-surface-variant">
					Import a cookies.txt file to allow downloads from sites requiring authentication (like
					YouTube, etc).
				</p>
			{/if}

			<div
				class="flex w-full shrink-0 flex-col gap-3 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center"
			>
				<button
					type="button"
					onclick={handleImportCookieFile}
					class="state-layer atacama-shape-morph text-sm font-medium flex w-full shrink-0 cursor-pointer items-center justify-center gap-2 bg-primary px-6 py-2.5 font-medium text-on-primary transition-colors outline-none sm:w-auto"
				>
					Import cookies.txt
				</button>
				<button
					type="button"
					onclick={handleDeleteCookieFile}
					class="state-layer atacama-shape-morph text-sm font-medium flex w-full shrink-0 cursor-pointer items-center justify-center gap-2 bg-error-container px-6 py-2.5 font-medium text-on-error-container transition-colors outline-none sm:w-auto"
				>
					Delete cookies
				</button>
				<button
					type="button"
					onclick={handleOpenCookieDirectory}
					class="state-layer atacama-shape-morph text-sm font-medium flex w-full shrink-0 cursor-pointer items-center justify-center gap-2 bg-secondary-container px-6 py-2.5 font-medium text-on-secondary-container transition-colors outline-none sm:w-auto"
				>
					Directory
				</button>
			</div>
		</div>
	</div>

	<!-- Engine Options -->
	<div class="flex flex-col gap-6">
		<h3
			class="border-b border-outline-variant/50 pb-2 text-lg font-semibold tracking-tight text-on-surface"
		>
			Engine options
		</h3>
		{@render textInput('user-agent', 'Custom user agent', 'text')}
		{@render toggleInput('disable-ipv6', 'Disable IPv6')}
		{@render toggleInput('async-dns', 'Asynchronous DNS')}
		{@render toggleInput('check-certificate', 'Verify SSL certificates')}

		<div class="mt-4 border-t border-outline-variant/50 pt-4">
			{@render textInput('rpc-listen-port', 'Aria2 RPC port (internal engine)', 'number')}
			<p class="mt-2 text-xs text-tertiary">
				Warning: Changing the RPC port might require restarting the app manually if connection is
				lost.
			</p>
		</div>
	</div>
</div>
