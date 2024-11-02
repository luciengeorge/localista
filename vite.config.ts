import {vitePlugin as remix} from '@remix-run/dev'
import dsv from '@rollup/plugin-dsv'
import {sentryVitePlugin} from '@sentry/vite-plugin'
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
			// 	clientFiles: ['app/routes/**/*.tsx', 'app/root.tsx'],
			ssrFiles: ['app/entry.server.tsx', 'app/routes/**/*.tsx', 'app/root.tsx'],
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
				v3_lazyRouteDiscovery: true,
				v3_throwAbortReason: true,
				v3_fetcherPersist: true,
				v3_relativeSplatPath: true,
			},
		}),
		tsconfigPaths(),
		envOnlyMacros(),
		dsv(),
		sentryVitePlugin({
			authToken: process.env.SENTRY_AUTH_TOKEN,
			org: 'localista-ak',
			project: 'localista',
		}),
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
