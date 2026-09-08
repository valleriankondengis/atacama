<script lang="ts">
	import { onMount } from 'svelte';

	let {
		value = $bindable(),
		options,
		onchange
	} = $props<{
		value: string;
		options: { value: string; label: string }[];
		onchange?: (val: string) => void;
	}>();

	let isOpen = $state(false);
	let selectRef: HTMLDivElement | undefined = $state(undefined);

	function handleToggle() {
		isOpen = !isOpen;
	}

	function handleSelect(val: string) {
		value = val;
		isOpen = false;
		if (onchange) onchange(val);
	}

	function handleClickOutside(event: MouseEvent) {
		if (selectRef && !selectRef.contains(event.target as Node)) {
			isOpen = false;
		}
	}

	onMount(() => {
		document.addEventListener('click', handleClickOutside);
		return () => {
			document.removeEventListener('click', handleClickOutside);
		};
	});

	// Elevate parent container z-index during dropdown expansion
	$effect(() => {
		if (selectRef) {
			const card = selectRef.closest('[class*="rounded"]');
			if (card instanceof HTMLElement) {
				if (isOpen) {
					card.style.position = 'relative';
					card.style.zIndex = '60';
					card.style.overflow = 'visible';
				} else {
					card.style.zIndex = '';
					card.style.overflow = '';
				}
			}
		}
	});

	let selectedLabel = $derived(
		options.find((o: { value: string; label: string }) => o.value === value)?.label || value
	);
</script>

<div class="relative w-full" bind:this={selectRef}>
	<button
		type="button"
		onclick={handleToggle}
		class="atacama-shape-morph text-base flex w-full cursor-pointer items-center justify-between rounded-md border border-outline bg-surface px-4 py-3 text-on-surface transition-colors outline-none focus:border-primary focus:ring-1 focus:ring-primary"
	>
		<span>{selectedLabel}</span>
		<span
			class="text-xs font-bold text-on-surface-variant transition-transform duration-300 {isOpen
				? 'rotate-180'
				: ''}">▼</span
		>
	</button>

	{#if isOpen}
		<div
			class="atacama-glass absolute z-50 mt-1 w-full overflow-hidden rounded-md border border-outline bg-surface-container-high/90 p-1 shadow-elevation-2"
		>
			<ul
				class="flex max-h-60 [scrollbar-width:none] flex-col gap-0.5 overflow-y-auto [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
			>
				{#each options as option}
					<li>
						<button
							type="button"
							class="state-layer atacama-shape-morph text-sm flex w-full cursor-pointer items-center justify-between rounded-sm px-3 py-2 text-left transition-all outline-none hover:rounded-md active:scale-[0.98] active:rounded-sm {value ===
							option.value
								? 'bg-secondary-container text-on-secondary-container'
								: 'text-on-surface'}"
							onclick={() => handleSelect(option.value)}
						>
							<span>{option.label}</span>
							{#if value === option.value}
								<span class="text-xs font-bold text-primary">✓</span>
							{/if}
						</button>
					</li>
				{/each}
			</ul>
		</div>
	{/if}
</div>
