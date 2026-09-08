<script lang="ts">
	let { plugins, openPluginDirectory, importPlugin, deletePlugin, togglePlugin, convertFileSrc } =
		$props<any>();
</script>

<div class="flex flex-col gap-6">
	<div
		class="flex flex-col justify-between gap-4 border-b border-outline-variant/50 pb-4 sm:flex-row sm:items-center"
	>
		<div>
			<h3 class="text-lg font-semibold tracking-tight text-on-surface">Plugin manager</h3>
			<p class="mt-1 text-sm text-on-surface-variant">
				Install, manage, and configure third-party plugins to extend Atacama's capabilities.
			</p>
		</div>
		<div class="flex w-full shrink-0 flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
			<button
				type="button"
				onclick={openPluginDirectory}
				class="state-layer atacama-shape-morph text-sm font-medium flex w-full shrink-0 cursor-pointer items-center justify-center gap-2 bg-secondary-container px-4 py-2 font-medium text-on-secondary-container transition-colors outline-none sm:w-auto sm:px-6 sm:py-2.5"
			>
				Directory
			</button>
			<button
				type="button"
				onclick={importPlugin}
				class="state-layer atacama-shape-morph text-sm font-medium flex w-full shrink-0 cursor-pointer items-center justify-center gap-2 bg-primary px-4 py-2 font-medium text-on-primary transition-colors outline-none sm:w-auto sm:px-6 sm:py-2.5"
			>
				Add plugin
			</button>
		</div>
	</div>

	<div class="flex flex-col gap-4">
		{#if plugins.length === 0}
			<div
				class="flex h-32 w-full flex-col items-center justify-center rounded-3xl border border-dashed border-outline"
			>
				<p class="text-sm text-on-surface-variant">No plugins installed.</p>
			</div>
		{:else}
			{#each plugins as plugin}
				<div
					class="flex flex-col items-start justify-between gap-4 rounded-3xl border border-outline-variant/50 bg-surface-container-highest/40 p-4 backdrop-blur-sm sm:flex-row sm:items-center"
				>
					<div class="flex items-center gap-4">
						{#if plugin.icon}
							{#if plugin.icon.endsWith('.svg')}
								<div
									class="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-outline-variant/50 bg-surface-variant/50 p-2"
								>
									<div
										class="h-full w-full bg-surface-container-highest"
										style="-webkit-mask-image: url('{convertFileSrc(
											plugin.path + '/' + plugin.icon
										)}'); -webkit-mask-size: contain; -webkit-mask-repeat: no-repeat; -webkit-mask-position: center; mask-image: url('{convertFileSrc(
											plugin.path + '/' + plugin.icon
										)}'); mask-size: contain; mask-repeat: no-repeat; mask-position: center;"
									></div>
								</div>
							{:else}
								<img
									src={convertFileSrc(plugin.path + '/' + plugin.icon)}
									alt={plugin.name}
									class="h-14 w-14 shrink-0 rounded-2xl border border-outline-variant/50 bg-surface-variant/50 object-contain p-2"
								/>
							{/if}
						{:else}
							<div
								class="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-outline-variant/50 bg-surface-variant/50 text-xs text-on-surface-variant"
							>
								EXT
							</div>
						{/if}
						<div class="flex flex-col">
							<h4 class="text-base font-semibold text-on-surface">
								{plugin.name}
								<span class="ml-2 text-xs font-normal text-on-surface-variant"
									>v{plugin.version}</span
								>
							</h4>
							{#if plugin.description}
								<p class="mt-1 text-sm text-on-surface-variant">
									{plugin.description}
								</p>
							{/if}
							{#if plugin.author}
								<p class="mt-1 text-xs text-on-surface-variant">
									By {plugin.author}
								</p>
							{/if}
						</div>
					</div>
					<div class="flex items-center gap-2 self-end sm:self-auto">
						{#if plugin.settingsUI}
							<button
								type="button"
								onclick={() =>
									window.AtacamaAPI.system.openPluginSettings(
										plugin.id,
										plugin.path,
										plugin.settingsUI
									)}
								class="state-layer atacama-shape-morph flex h-8 cursor-pointer items-center justify-center rounded-2xl bg-secondary-container px-3 text-xs font-bold text-on-secondary-container transition-colors outline-none hover:bg-secondary hover:text-on-secondary"
								title="Plugin Settings"
							>
								SET
							</button>
						{/if}

						<button
							type="button"
							onclick={() => deletePlugin(plugin.id)}
							class="state-layer atacama-shape-morph flex h-8 cursor-pointer items-center justify-center rounded-2xl bg-error-container px-3 text-xs font-bold text-on-error-container transition-colors outline-none hover:bg-error hover:text-on-error"
							title="Delete Plugin"
						>
							DEL
						</button>

						<button
							type="button"
							aria-label="Toggle Plugin"
							onclick={() => togglePlugin(plugin.id, !plugin.enabled)}
							class="relative inline-flex h-8 w-14 shrink-0 cursor-pointer items-center rounded-full border-2 transition-colors duration-200 ease-in-out focus:outline-none {plugin.enabled
								? 'border-primary bg-primary'
								: 'border-outline bg-surface-container-highest'}"
						>
							<span
								class="inline-block h-6 w-6 transform rounded-full transition-all duration-200 ease-in-out {plugin.enabled
									? 'translate-x-6 bg-on-primary'
									: 'translate-x-1 bg-outline'}"
							></span>
						</button>
					</div>
				</div>
			{/each}
		{/if}
	</div>
	<p class="mt-2 text-[11px] font-medium text-tertiary">
		Note: Enabling, disabling, or adding plugins requires saving settings. The app will restart
		automatically to apply changes.
	</p>
</div>
