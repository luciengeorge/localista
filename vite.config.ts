import {vitePlugin as remix} from '@remix-run/dev'
import dsv from '@rollup/plugin-dsv'
import {sentryVitePlugin} from '@sentry/vite-plugin'
import {flatRoutes} from 'remix-flat-routes'
import {defineConfig} from 'vite'
import envOnly from 'vite-env-only'
import tsconfigPaths from 'vite-tsconfig-paths'

declare module '@remix-run/server-runtime' {
	interface Future {
		unstable_singleFetch: true
	}
}

export default defineConfig({
	server: {
		port: 3000,
	},
	clearScreen: false,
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
				unstable_singleFetch: true,
			},
		}),
		tsconfigPaths(),
		envOnly(),
		dsv(),
		sentryVitePlugin({
			org: 'localista-ak',
			project: 'localista',
			url: 'https://sentry.io/',
		}),
	],
	build: {
		cssMinify: process.env.NODE_ENV === 'production',
		sourcemap: true,
	},
	resolve: {
		alias: {
			'.prisma/client/index-browser':
				'./node_modules/.prisma/client/index-browser.js',
		},
	},
})
