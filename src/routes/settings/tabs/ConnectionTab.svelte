<script lang="ts">
	let { config = $bindable(), textInput } = $props<any>();
</script>

<div class="flex flex-col gap-6">
	<div class="grid grid-cols-1 gap-6 sm:grid-cols-2">
		{@render textInput('max-connection-per-server', 'Max connections per server', 'number')}
		{@render textInput('split', 'Split (Connections per file)', 'number')}
	</div>
	{@render textInput('min-split-size', 'Min split size (e.g. 20M)', 'text')}

	<div class="grid grid-cols-1 gap-6 sm:grid-cols-2">
		{@render textInput(
			'max-overall-download-limit',
			'Global download limit (0 for unlimited)',
			'text'
		)}
		{@render textInput('max-overall-upload-limit', 'Global upload limit (0 for unlimited)', 'text')}
	</div>
</div>
