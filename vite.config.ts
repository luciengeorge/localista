import {reactRouter} from '@react-router/dev/vite'
import dsv from '@rollup/plugin-dsv'
import {defineConfig} from 'vite'
import {envOnlyMacros} from 'vite-env-only'
import tsconfigPaths from 'vite-tsconfig-paths'

declare module '@remix-run/server-runtime' {
	interface Future {
		v3_singleFetch: true
	}
}

export default defineConfig({
	server: {
		port: 3000,
		warmup: {
			ssrFiles: ['app/**/*.tsx'],
		},
	},
	clearScreen: false,
	optimizeDeps: {
		exclude: ['@appsignal/nodejs'],
		entries: [],
	},
	plugins: [reactRouter(), tsconfigPaths(), envOnlyMacros(), dsv()],
	build: {
		sourcemap: process.env.NODE_ENV !== 'production',
		cssMinify: process.env.NODE_ENV === 'production',
	},
	resolve: {
		alias: {
			'.prisma/client/index-browser':
				'./node_modules/.prisma/client/index-browser.js',
		},
		dedupe: ['react', 'react-dom', 'react-router-dom', 'react-router'],
	},
	ssr: {
		noExternal: ['react-router', 'react-router-dom'],
	},
})
