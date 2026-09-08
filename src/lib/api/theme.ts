// Exposes utilities to dynamically alter the look and feel of the application context.
export const themeApi = {
	// Dynamically overrides the primary CSS variables using a complete 50-950 palette map.
	setPrimaryPalette: (palette: Record<number, string>) => {
		const root = document.documentElement;
		Object.entries(palette).forEach(([shade, color]) => {
			root.style.setProperty(`--color-primary-${shade}`, color);
		});
	},

	// Automatically generates a full 11-shade palette from a single base hex color using CSS color-mix().
	setPrimaryColor: (hexColor: string, foregroundColor?: string) => {
		const root = document.documentElement;
		root.style.setProperty('--color-primary-base', hexColor);

		if (foregroundColor) {
			root.style.setProperty('--color-primary-foreground', foregroundColor);
		} else {
			// Intelligent fallback: ensures text remains highly visible on colored components
			root.style.setProperty('--color-primary-foreground', 'white');
		}

		// Generate the 50-950 algorithmic scale
		root.style.setProperty(
			'--color-primary-50',
			'color-mix(in oklch, var(--color-primary-base) 10%, white)'
		);
		root.style.setProperty(
			'--color-primary-100',
			'color-mix(in oklch, var(--color-primary-base) 20%, white)'
		);
		root.style.setProperty(
			'--color-primary-200',
			'color-mix(in oklch, var(--color-primary-base) 40%, white)'
		);
		root.style.setProperty(
			'--color-primary-300',
			'color-mix(in oklch, var(--color-primary-base) 60%, white)'
		);
		root.style.setProperty(
			'--color-primary-400',
			'color-mix(in oklch, var(--color-primary-base) 80%, white)'
		);
		root.style.setProperty('--color-primary-500', 'var(--color-primary-base)');
		root.style.setProperty(
			'--color-primary-600',
			'color-mix(in oklch, var(--color-primary-base) 80%, black)'
		);
		root.style.setProperty(
			'--color-primary-700',
			'color-mix(in oklch, var(--color-primary-base) 60%, black)'
		);
		root.style.setProperty(
			'--color-primary-800',
			'color-mix(in oklch, var(--color-primary-base) 40%, black)'
		);
		root.style.setProperty(
			'--color-primary-900',
			'color-mix(in oklch, var(--color-primary-base) 20%, black)'
		);
		root.style.setProperty(
			'--color-primary-950',
			'color-mix(in oklch, var(--color-primary-base) 10%, black)'
		);
	},

	// Low-level utility to manually override specific CSS variables globally.
	setVariable: (name: string, value: string) => {
		document.documentElement.style.setProperty(name, value);
	},

	// Injects raw CSS payload into the document head safely.
	injectCSS: (id: string, css: string) => {
		let style = document.getElementById(id) as HTMLStyleElement;
		if (!style) {
			style = document.createElement('style');
			style.id = id;
			document.head.appendChild(style);
		}
		style.textContent = css;
	}
};
