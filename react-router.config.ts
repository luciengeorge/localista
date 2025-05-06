import type {Config} from '@react-router/dev/config'
import {sentryOnBuildEnd} from '@sentry/react-router'
import {vercelPreset} from '@vercel/react-router/vite'

export default {
	ssr: true,
	future: {
		unstable_optimizeDeps: true,
	},
	presets: [vercelPreset()],
	buildEnd: async ({viteConfig, reactRouterConfig, buildManifest}) => {
		if (
			// process.env.NODE_ENV === 'production' &&
			process.env.SENTRY_AUTH_TOKEN
		) {
			await sentryOnBuildEnd({
				viteConfig,
				reactRouterConfig,
				buildManifest,
			})
		}
	},
} satisfies Config
