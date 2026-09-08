<script lang="ts">
	let {
		value = $bindable(),
		id = undefined,
		min = undefined,
		max = undefined,
		placeholder = '',
		disabled = false,
		onchange = undefined
	} = $props<{
		value: string | number;
		id?: string;
		min?: number | string;
		max?: number | string;
		placeholder?: string;
		disabled?: boolean;
		onchange?: (val: string | number) => void;
	}>();

	function stepUp() {
		let v = Number(value);
		if (!isNaN(v)) {
			let next = v + 1;
			if (max !== undefined && next > Number(max)) next = Number(max);
			value = typeof value === 'string' ? String(next) : next;
			if (onchange) onchange(value);
		}
	}

	function stepDown() {
		let v = Number(value);
		if (!isNaN(v)) {
			let next = v - 1;
			if (min !== undefined && next < Number(min)) next = Number(min);
			value = typeof value === 'string' ? String(next) : next;
			if (onchange) onchange(value);
		}
	}

	function handleInput(e: Event) {
		const target = e.target as HTMLInputElement;
		if (onchange) onchange(target.value);
	}
</script>

<div class="relative flex items-center">
	<input
		{id}
		type="number"
		bind:value
		{min}
		{max}
		{placeholder}
		{disabled}
		oninput={handleInput}
		class="w-full rounded-lg border border-outline bg-surface px-4 py-3 text-sm text-on-surface transition-colors outline-none focus:border-primary focus:ring-1 focus:ring-primary"
	/>
	<div class="absolute right-3 flex flex-col items-center gap-0.5">
		<button
			type="button"
			aria-label="Increase value"
			title="Increase value"
			tabindex="-1"
			onclick={stepUp}
			{disabled}
			class="state-layer atacama-icon-btn-morph flex cursor-pointer items-center justify-center rounded-sm p-1 text-[10px] leading-none font-bold text-on-surface-variant transition-colors outline-none hover:text-on-surface disabled:cursor-not-allowed disabled:opacity-50"
		>
			▲
		</button>
		<button
			type="button"
			aria-label="Decrease value"
			title="Decrease value"
			tabindex="-1"
			onclick={stepDown}
			{disabled}
			class="state-layer atacama-icon-btn-morph flex cursor-pointer items-center justify-center rounded-sm p-1 text-[10px] leading-none font-bold text-on-surface-variant transition-colors outline-none hover:text-on-surface disabled:cursor-not-allowed disabled:opacity-50"
		>
			▼
		</button>
	</div>
</div>

<style>
	/* Hide default spin buttons for Chrome, Safari, Edge, Opera */
	input::-webkit-outer-spin-button,
	input::-webkit-inner-spin-button {
		-webkit-appearance: none;
		margin: 0;
	}

	/* Hide default spin buttons for Firefox */
	input[type='number'] {
		-moz-appearance: textfield;
	}
</style>
