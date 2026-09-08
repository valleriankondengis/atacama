<script lang="ts">
	let { config = $bindable(), textInput, toggleInput } = $props<any>();
</script>

<div class="flex flex-col gap-6">
	<div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
		{@render toggleInput('enable-dht', 'Enable DHT')}
		{@render toggleInput('enable-dht6', 'Enable DHT IPv6')}
		{@render toggleInput('enable-peer-exchange', 'Peer exchange (PEX)')}
		{@render toggleInput('bt-enable-lpd', 'Local Peer discovery')}
		{@render toggleInput('bt-require-crypto', 'Require encryption')}
	</div>

	<div class="grid grid-cols-1 gap-6 sm:grid-cols-2">
		{@render textInput('listen-port', 'Torrent port (e.g. 6881-6999)', 'text')}
		{@render textInput('dht-listen-port', 'DHT port (e.g. 6881-6999)', 'text')}
		{@render textInput('seed-ratio', 'Seed ratio (0.0 for unlimited)', 'text')}
	</div>

	<div class="flex flex-col gap-2">
		<label for="bt-tracker" class="text-sm font-medium text-on-surface">Torrent trackers</label>
		<textarea
			id="bt-tracker"
			bind:value={config['bt-tracker']}
			placeholder="e.g. udp://tracker.opentrackr.org:1337/announce"
			class="min-h-[80px] w-full resize-y rounded-lg border border-outline bg-surface px-4 py-3 text-sm text-on-surface transition-colors outline-none focus:border-primary focus:ring-1 focus:ring-primary"
		></textarea>
		<p class="text-xs text-on-surface-variant">
			Multiple trackers must be separated by commas without spaces.
		</p>
	</div>
</div>
