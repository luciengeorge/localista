import {vitePlugin as remix} from '@remix-run/dev'
import {installGlobals} from '@remix-run/node'
import dsv from '@rollup/plugin-dsv'
import morgan from 'morgan'
import {remixDevTools} from 'remix-development-tools'
import {flatRoutes} from 'remix-flat-routes'
import {defineConfig, type ViteDevServer} from 'vite'
import envOnly from 'vite-env-only'
import tsconfigPaths from 'vite-tsconfig-paths'

installGlobals()

export default defineConfig({
	server: {
		port: 3000,
	},
	clearScreen: false,
	plugins: [
		remixDevTools(),
		morganPlugin(),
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
		}),
		tsconfigPaths(),
		envOnly(),
		dsv(),
	],
	build: {
		cssMinify: process.env.NODE_ENV === 'production',
	},
})

function morganPlugin() {
	return {
		name: 'morgan-plugin',
		configureServer(server: ViteDevServer) {
			return () => {
				server.middlewares.use(morgan('dev'))
			}
		},
	}
}
