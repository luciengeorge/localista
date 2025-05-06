import {reactRouter} from '@react-router/dev/vite'
import dsv from '@rollup/plugin-dsv'
import {
	type SentryReactRouterBuildOptions,
	sentryReactRouter,
} from '@sentry/react-router'
import {defineConfig} from 'vite'
import {envOnlyMacros} from 'vite-env-only'
import tsconfigPaths from 'vite-tsconfig-paths'

export default defineConfig(config => ({
	ssr: {
		noExternal: ['@hugeicons/react', 'intl-tel-input', 'date-fns'],
	},
	server: {
		allowedHosts:
			process.env.NODE_ENV === 'development'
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
		entries: [],
		include: ['intl-tel-input/react'],
	},
	sentryConfig,
	plugins: [
		reactRouter(),
		tsconfigPaths(),
		envOnlyMacros(),
		dsv(),
		/* process.env.NODE_ENV === 'production' && */ process.env.SENTRY_AUTH_TOKEN
			? sentryReactRouter(sentryConfig, config)
			: null,
	],
	resolve: {
		alias: {
			'.prisma/client/index-browser':
				'./node_modules/.prisma/client/index-browser.js',
		},
	},
}))

const sentryConfig: SentryReactRouterBuildOptions = {
	authToken: process.env.SENTRY_AUTH_TOKEN,
	org: process.env.SENTRY_ORG,
	project: process.env.SENTRY_PROJECT,

	unstable_sentryVitePluginOptions: {
		release: {
			name: process.env.VERCEL_GIT_COMMIT_SHA,
			setCommits: {
				auto: true,
			},
		},
		sourcemaps: {
			filesToDeleteAfterUpload: ['./build/**/*.map', '.server-build/**/*.map'],
		},
	},
}
