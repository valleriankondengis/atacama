import adapter from '@sveltejs/adapter-static';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

/** @type {import('@sveltejs/kit').Config} */
const config = {
	preprocess: vitePreprocess(),
	kit: {
		// Konfigurasi adapter statis untuk Tauri
		adapter: adapter({
			fallback: 'index.html', // Wajib untuk Tauri (SPA mode)
			strict: false
		})
	}
};

export default config;
