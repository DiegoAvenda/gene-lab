import tailwindcss from '@tailwindcss/vite';
import adapterNode from '@sveltejs/adapter-node';
import adapterVercel from '@sveltejs/adapter-vercel';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

// Node output is the portable default (including local Windows builds).
// Set ADAPTER=vercel when deploying to Vercel.
const adapter = process.env.ADAPTER === 'vercel' ? adapterVercel() : adapterNode();

export default defineConfig({
	plugins: [
		tailwindcss(),
		sveltekit({
			compilerOptions: {
				// Force runes mode for the project, except for libraries.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},
			adapter,
			typescript: {
				config: (config) => {
					config.include.push('../vitest.config.ts', '../playwright.config.ts');
				}
			}
		})
	]
});
