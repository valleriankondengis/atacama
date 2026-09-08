<script lang="ts">
	import pkg from '../../../package.json';

	// Formatting the app name nicely
	const appName = pkg.name.charAt(0).toUpperCase() + pkg.name.slice(1);
	const version = pkg.version;
	const author = pkg.author;
	const website = pkg.website;
	const description = pkg.description;
	const deps = { ...pkg.dependencies, ...pkg.devDependencies };
	const cleanVersion = (v: string) => (v ? v.replace(/^[^\d]+/, '') : '');

	const techStack = [
		`SvelteKit v${cleanVersion(deps['@sveltejs/kit'])}`,
		`Svelte v${cleanVersion(deps['svelte'])}`,
		`Tauri v${cleanVersion(deps['@tauri-apps/api'])}`,
		`Tailwind CSS v${cleanVersion(deps['tailwindcss'])}`,
		`TypeScript v${cleanVersion(deps['typescript'])}`,
		`Aria2 (Native)`
	];
</script>

<svelte:head>
	<title>About - {appName}</title>
</svelte:head>

<div class="z-0 flex flex-col gap-6">
	<header class="flex min-h-[40px] shrink-0 items-center justify-between gap-4">
		<h1 class="text-2xl font-semibold tracking-tight text-on-surface">About</h1>
	</header>

	<div class="pb-4">
		<div
			class="flex w-full flex-col items-center justify-center gap-8 rounded-3xl border border-outline-variant bg-surface-container p-6 text-center backdrop-blur-2xl sm:p-12"
		>
			<div class="flex flex-col items-center gap-4">
				<div class="flex h-32 w-32 items-center justify-center overflow-hidden">
					<img src="/favicon.png" alt="{appName} Logo" class="h-24 w-24 object-contain" />
				</div>

				<div>
					<h2 class="text-3xl font-bold tracking-tight text-on-surface">
						{appName}
					</h2>
					<p class="mt-1 text-on-surface-variant">Version {version}</p>
					{#if description}
						<p class="mt-3 max-w-2xl text-sm leading-relaxed text-on-surface-variant">
							{description}
						</p>
					{/if}
				</div>
			</div>

			{#if website}
				<div>
					<a
						href={website}
						target="_blank"
						rel="noopener noreferrer"
						class="inline-flex cursor-pointer items-center justify-center rounded-2xl bg-surface-container-high px-6 py-2.5 text-sm font-medium text-on-surface transition-colors hover:bg-surface-container-highest"
					>
						Website
					</a>
				</div>
			{/if}

			<div class="flex flex-col gap-1">
				<p class="text-sm font-medium text-on-surface">Maintainer</p>
				<p class="text-on-surface-variant">{author}</p>
			</div>

			<div class="flex w-full flex-col items-center gap-3">
				<p class="text-sm font-medium text-on-surface">Stack</p>
				<div class="flex flex-wrap items-center justify-center gap-2 text-xs">
					{#each techStack as tech}
						<span
							class="rounded-full bg-surface-container-high px-3 py-1.5 font-medium text-on-surface"
							>{tech}</span
						>
					{/each}
				</div>
			</div>
		</div>
	</div>
</div>
