<script lang="ts">
	import CustomDropdown from '$lib/components/ui/CustomDropdown.svelte';
	let { config = $bindable(), textInput, toggleInput, handleBrowse } = $props<any>();
</script>

<div class="flex flex-col gap-6">
	<div class="flex flex-col gap-2">
		<label for="dir" class="text-xs font-medium text-on-surface">Default download directory</label>
		<div class="flex flex-col gap-2 sm:flex-row">
			<input
				id="dir"
				type="text"
				bind:value={config.dir}
				class="w-full rounded-lg border border-outline bg-surface px-4 py-3 text-sm text-on-surface transition-colors outline-none focus:border-primary focus:ring-1 focus:ring-primary"
			/>
			<button
				type="button"
				onclick={handleBrowse}
				class="state-layer atacama-shape-morph text-sm font-medium w-full shrink-0 cursor-pointer bg-secondary-container px-6 py-2.5 text-on-secondary-container outline-none sm:w-auto"
			>
				Browse
			</button>
		</div>
	</div>

	{@render textInput('max-concurrent-downloads', 'Max concurrent downloads', 'number')}
	{@render textInput('disk-cache', 'Disk cache (e.g. 64M)', 'text')}

	<div class="flex flex-col gap-2">
		<label for="file-allocation" class="text-xs font-medium text-on-surface">File allocation</label>
		<CustomDropdown
			bind:value={config['file-allocation']}
			options={[
				{ value: 'none', label: 'None' },
				{ value: 'prealloc', label: 'Prealloc' },
				{ value: 'trunc', label: 'Trunc' },
				{ value: 'falloc', label: 'Falloc' }
			]}
		/>
	</div>

	{@render toggleInput('continue', 'Resume incomplete downloads')}
</div>
