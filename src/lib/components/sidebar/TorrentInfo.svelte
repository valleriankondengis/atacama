<script lang="ts">
	let { bittorrent } = $props<{ bittorrent: any }>();
</script>

{#if bittorrent}
	{@const bt = bittorrent}
	{@const info = bt.info || {}}
	{@const author = bt.author || info.author}
	{@const creationDate = bt.creationDate || info.creationDate}
	{@const comment = bt.comment || info.comment}

	<div class="mt-3 flex flex-col gap-1">
		{#if author}
			<div class="text-xs text-on-surface-variant">
				<span class="font-medium text-on-surface">Author:</span>
				{author}
			</div>
		{/if}
		{#if creationDate}
			<div class="text-xs text-on-surface-variant">
				<span class="font-medium text-on-surface">Created:</span>
				{new Date(parseInt(creationDate) * 1000).toLocaleString()}
			</div>
		{/if}
		{#if comment}
			<div class="text-xs text-on-surface-variant">
				<span class="font-medium text-on-surface">Comment:</span>
				{comment}
			</div>
		{/if}
	</div>
{/if}
