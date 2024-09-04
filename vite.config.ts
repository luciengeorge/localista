import {vitePlugin as remix} from '@remix-run/dev'
import {installGlobals} from '@remix-run/node'
import dsv from '@rollup/plugin-dsv'
import {vercelPreset} from '@vercel/remix/vite'
import {flatRoutes} from 'remix-flat-routes'
import {defineConfig} from 'vite'
import {envOnlyMacros} from 'vite-env-only'
import {nodePolyfills} from 'vite-plugin-node-polyfills'
import tsconfigPaths from 'vite-tsconfig-paths'

installGlobals()

export default defineConfig({
	clearScreen: false,
	plugins: [
		remix({
			presets: [vercelPreset()],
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
		nodePolyfills({
			globals: {
				Buffer: true,
				global: true,
				process: true,
			},
		}),
		tsconfigPaths(),
		envOnlyMacros(),
		dsv(),
	],
	resolve: {
		alias: {
			'.prisma/client/index-browser':
				'./node_modules/.prisma/client/index-browser.js',
		},
	},
})
