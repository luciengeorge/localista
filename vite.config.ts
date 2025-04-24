import {reactRouter} from '@react-router/dev/vite'
import dsv from '@rollup/plugin-dsv'
import {defineConfig} from 'vite'
import {envOnlyMacros} from 'vite-env-only'
import tsconfigPaths from 'vite-tsconfig-paths'

export default defineConfig(({mode}) => ({
	ssr: {
		noExternal: ['@hugeicons/react', 'intl-tel-input', 'date-fns'],
	},
	server: {
		allowedHosts:
			mode === 'development'
				? ['localista.ngrok.app', 'localista-will.ngrok.app']
				: [],
		port: 3000,
		warmup: {
			ssrFiles: ['app/**/*.tsx'],
		},
		fs: {
			strict: true,
			allow: ['app', 'node_modules/intl-tel-input', '.'],
		},
		watch: {
			usePolling: false,
		},
	},
	clearScreen: false,
	optimizeDeps: {
		exclude: ['@appsignal/nodejs'],
		entries: [],
		include: ['intl-tel-input/react'],
	},
	plugins: [reactRouter(), tsconfigPaths(), envOnlyMacros(), dsv()],
	resolve: {
		alias: {
			'.prisma/client/index-browser':
				'./node_modules/.prisma/client/index-browser.js',
		},
	},
}))
