import {vitePlugin as remix} from '@remix-run/dev'
import {installGlobals} from '@remix-run/node'
import dsv from '@rollup/plugin-dsv'
import {vercelPreset} from '@vercel/remix/vite'
import {flatRoutes} from 'remix-flat-routes'
import {defineConfig} from 'vite'
import envOnly from 'vite-env-only'
import tsconfigPaths from 'vite-tsconfig-paths'

installGlobals()

export default defineConfig({
	server: {
		port: 3000,
	},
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
		tsconfigPaths(),
		envOnly(),
		dsv(),
	],
	resolve: {
		alias: {
			'.prisma/client/index-browser':
				'./node_modules/.prisma/client/index-browser.js',
		},
	},
	build: {
		minify: process.env.NODE_ENV === 'production',
		cssMinify: process.env.NODE_ENV === 'production',
	},
})
