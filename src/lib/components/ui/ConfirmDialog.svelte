<script lang="ts">
	import { appState } from '$lib/state/appState.svelte';

	function close() {
		if (appState.confirmDialog) {
			appState.confirmDialog.onCancel();
		}
	}

	function confirm() {
		if (appState.confirmDialog) {
			appState.confirmDialog.onConfirm();
		}
	}
</script>

{#if appState.confirmDialog}
	<!-- svelte-ignore a11y_click_events_have_key_events -->
	<!-- svelte-ignore a11y_no_static_element_interactions -->
	<div
		class="fixed inset-0 z-[100] flex items-center justify-center bg-transparent backdrop-blur-sm transition-opacity"
		onclick={close}
	>
		<div
			class="atacama-glass w-full max-w-md rounded-xl bg-surface-container-high/90 p-6 shadow-elevation-3 transition-all"
			onclick={(e) => e.stopPropagation()}
		>
			<!-- Dialog Header Section -->
			<div class="mb-4 flex items-center justify-between">
				<div class="flex items-center gap-3">
					<div
						class="flex h-10 w-10 items-center justify-center rounded-full bg-error-container text-on-error-container"
					>
						<span class="text-lg font-semibold tracking-tight font-bold">!</span>
					</div>
					<h3 class="text-xl font-semibold tracking-tight text-on-surface">
						{appState.confirmDialog.title}
					</h3>
				</div>
				<button
					type="button"
					aria-label="Close dialog"
					class="state-layer atacama-icon-btn-morph flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-on-surface-variant outline-none"
					onclick={close}
				>
					<span class="text-sm font-medium font-bold">✕</span>
				</button>
			</div>

			<!-- Dialog Content Section -->
			<div class="mb-8 px-2">
				<p class="text-sm text-on-surface-variant">
					{appState.confirmDialog.message}
				</p>
			</div>

			<!-- Dialog Action Buttons -->
			<div class="flex items-center justify-end gap-2">
				<button
					class="state-layer atacama-shape-morph text-sm font-medium cursor-pointer rounded-full px-6 py-2.5 text-primary outline-none"
					onclick={close}
				>
					No
				</button>
				<button
					class="state-layer atacama-shape-morph text-sm font-medium cursor-pointer rounded-full bg-primary px-6 py-2.5 text-on-primary outline-none"
					onclick={confirm}
				>
					Yes
				</button>
			</div>
		</div>
	</div>
{/if}
