<script lang="ts">
	import { appState } from '$lib/state/appState.svelte';

	// Retrieve current active route for navigation state binding
	let { currentRoute = '/' }: { currentRoute?: string } = $props();
</script>

<aside
	class="atacama-glass-subtle z-10 flex h-full w-16 flex-shrink-0 flex-col items-center border-r border-outline-variant/30 bg-surface-container/80 py-4 transition-[width,padding] duration-300 ease-emphasized sm:w-24 sm:py-8"
>
	<!-- Header Navigation Section -->
	<div class="flex w-full shrink-0 flex-col items-center gap-4 sm:gap-6">
		<div class="transition-margin shrink-0 duration-300 ease-emphasized">
			<div
				class="flex h-10 w-10 items-center justify-center transition-colors duration-300 ease-emphasized select-none sm:h-12 sm:w-12"
			>
				<img
					src="/favicon.png"
					alt="Logo"
					class="h-8 w-8 object-contain transition-[width,height] duration-300 ease-emphasized sm:h-10 sm:w-10"
				/>
			</div>
		</div>

		<!-- FAB (Floating Action Button) Atacama Style -->
		<button
			onclick={() => (appState.isAddModalOpen = true)}
			class="state-layer atacama-fab-morph flex h-14 w-14 shrink-0 cursor-pointer items-center justify-center rounded-2xl bg-primary-container text-on-primary-container shadow-elevation-3 outline-none hover:shadow-elevation-4 sm:h-16 sm:w-16"
			aria-label="Add new download task"
			title="Add New Download"
		>
			<i
				class="fa-solid fa-plus text-xl transition-[font-size] duration-300 ease-emphasized sm:text-2xl"
			></i>
		</button>

		<hr
			class="w-8 shrink-0 border-outline-variant/50 transition-[width] duration-300 ease-emphasized sm:w-12"
		/>
	</div>

	<!-- Main Navigation Section (Navigation Rail pattern) -->
	<nav
		class="flex w-full flex-1 [scrollbar-width:none] flex-col items-center gap-2 overflow-y-auto py-4 [-ms-overflow-style:none] sm:gap-3 sm:py-6 [&::-webkit-scrollbar]:hidden"
	>
		<a
			href="/"
			class="group text-xs font-medium flex flex-col items-center gap-1 transition-colors duration-300 ease-emphasized outline-none {currentRoute ===
			'/'
				? 'text-on-surface'
				: 'text-on-surface-variant'}"
			aria-label="Navigate to Active Downloads"
			title="Active Downloads"
		>
			<div
				data-active={currentRoute === '/'}
				class="state-layer atacama-nav-morph flex h-8 w-14 items-center justify-center rounded-full {currentRoute ===
				'/'
					? 'bg-secondary-container text-on-secondary-container'
					: 'text-on-surface-variant'}"
			>
				<i class="fa-solid fa-arrow-down text-lg"></i>
			</div>
			<!-- Optional Label -->
			<span class="sr-only">Active</span>
		</a>

		<a
			href="/finished"
			class="group text-xs font-medium flex flex-col items-center gap-1 transition-colors duration-300 ease-emphasized outline-none {currentRoute?.startsWith(
				'/finished'
			)
				? 'text-on-surface'
				: 'text-on-surface-variant'}"
			aria-label="Navigate to Finished tasks"
			title="Finished Downloads"
		>
			<div
				data-active={currentRoute?.startsWith('/finished')}
				class="state-layer atacama-nav-morph flex h-8 w-14 items-center justify-center rounded-full {currentRoute?.startsWith(
					'/finished'
				)
					? 'bg-secondary-container text-on-secondary-container'
					: 'text-on-surface-variant'}"
			>
				<i class="fa-solid fa-check text-lg"></i>
			</div>
			<span class="sr-only">Finished</span>
		</a>

		<!-- Dynamically Injected Plugin Pages -->
		{#each appState.pluginPages as page}
			<a
				href="/plugin/{page.id}"
				class="group text-xs font-medium flex flex-col items-center gap-1 transition-colors duration-300 ease-emphasized outline-none {currentRoute?.startsWith(
					`/plugin/${page.id}`
				)
					? 'text-on-surface'
					: 'text-on-surface-variant'}"
				aria-label="Navigate to {page.tooltip}"
				title={page.tooltip}
			>
				<div
					data-active={currentRoute?.startsWith(`/plugin/${page.id}`)}
					class="state-layer atacama-nav-morph flex h-8 w-14 items-center justify-center rounded-full {currentRoute?.startsWith(
						`/plugin/${page.id}`
					)
						? 'bg-secondary-container text-on-secondary-container'
						: 'text-on-surface-variant'}"
				>
					{#if page.iconClass.includes('.') || page.iconClass.includes('/')}
						<div
							class="h-5 w-5 bg-current transition-all duration-300 ease-emphasized sm:h-6 sm:w-6"
							style="-webkit-mask-image: url('{page.iconClass}'); -webkit-mask-size: contain; -webkit-mask-repeat: no-repeat; -webkit-mask-position: center; mask-image: url('{page.iconClass}'); mask-size: contain; mask-repeat: no-repeat; mask-position: center;"
						></div>
					{:else}
						<i class="{page.iconClass} text-lg"></i>
					{/if}
				</div>
			</a>
		{/each}
	</nav>

	<!-- Footer Action Section -->
	<div class="mt-auto flex w-full shrink-0 flex-col items-center gap-2 sm:gap-3">
		<hr
			class="mb-1 w-8 shrink-0 border-outline-variant/50 transition-[width] duration-300 ease-emphasized sm:mb-2 sm:w-12"
		/>

		<a
			href="/about"
			class="group text-xs font-medium flex flex-col items-center gap-1 transition-colors duration-300 ease-emphasized outline-none {currentRoute?.startsWith(
				'/about'
			)
				? 'text-on-surface'
				: 'text-on-surface-variant'}"
			aria-label="Navigate to About"
			title="About"
		>
			<div
				data-active={currentRoute?.startsWith('/about')}
				class="state-layer atacama-nav-morph flex h-8 w-14 items-center justify-center rounded-full {currentRoute?.startsWith(
					'/about'
				)
					? 'bg-secondary-container text-on-secondary-container'
					: 'text-on-surface-variant'}"
			>
				<i class="fa-solid fa-circle-info text-lg"></i>
			</div>
		</a>

		<a
			href="/settings"
			class="group text-xs font-medium flex flex-col items-center gap-1 transition-colors duration-300 ease-emphasized outline-none {currentRoute?.startsWith(
				'/settings'
			)
				? 'text-on-surface'
				: 'text-on-surface-variant'}"
			aria-label="Navigate to Settings"
			title="Settings"
		>
			<div
				data-active={currentRoute?.startsWith('/settings')}
				class="state-layer atacama-nav-morph flex h-8 w-14 items-center justify-center rounded-full {currentRoute?.startsWith(
					'/settings'
				)
					? 'bg-secondary-container text-on-secondary-container'
					: 'text-on-surface-variant'}"
			>
				<i class="fa-solid fa-gear text-lg"></i>
			</div>
		</a>
	</div>
</aside>
