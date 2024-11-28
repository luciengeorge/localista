import {vitePlugin as remix} from '@remix-run/dev'
import dsv from '@rollup/plugin-dsv'
import {flatRoutes} from 'remix-flat-routes'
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
			ssrFiles: [
				// 'app/routes/**/*.tsx',
				// 'app/root.tsx',
				// 'app/components/**/*/tsx',
				'app/**/*.tsx',
			],
		},
	},
	clearScreen: false,
	optimizeDeps: {
		exclude: ['@appsignal/nodejs'],
		entries: [],
	},
	plugins: [
		remix({
			ignoredRouteFiles: ['**/*.css'],
			routes: async defineRoutes => {
				return flatRoutes('routes', defineRoutes, {
					ignoredRouteFiles: [
						'.*',
						'**/*.css',
						'**/*.test.{js,jsx,ts,tsx}',
						'**/__*.*',
					],
				})
			},
			future: {
				v3_singleFetch: true,
				v3_lazyRouteDiscovery: false,
				v3_throwAbortReason: true,
				v3_fetcherPersist: true,
				v3_relativeSplatPath: true,
				unstable_optimizeDeps: true,
			},
		}),
		tsconfigPaths(),
		envOnlyMacros(),
		dsv(),
	],
	build: {
		sourcemap: process.env.NODE_ENV !== 'production',
		cssMinify: process.env.NODE_ENV === 'production',
	},
	resolve: {
		alias: {
			'.prisma/client/index-browser':
				'./node_modules/.prisma/client/index-browser.js',
		},
	},
})
