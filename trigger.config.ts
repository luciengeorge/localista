import {prismaExtension} from '@trigger.dev/build/extensions/prisma'
import {defineConfig, timeout} from '@trigger.dev/sdk/v3'

export default defineConfig({
	project: 'proj_qmsoqachsngckxkmqqiq',
	logLevel: 'log',
	retries: {
		enabledInDev: true,
		default: {
			maxAttempts: 3,
			minTimeoutInMs: 1000,
			maxTimeoutInMs: 10000,
			factor: 2,
			randomize: true,
		},
	},
	maxDuration: timeout.None,
	dirs: ['app/tasks'],
	build: {
		extensions: [
			prismaExtension({
				schema: 'prisma/schema.prisma',
				migrate: true,
				directUrlEnvVarName: 'DATABASE_URL_UNPOOLED',
			}),
		],
		external: [
			'@appsignal/nodejs',
			'isomorphic-dompurify',
			'@maily-to/render',
			'@react-email/render',
			'@react-email/components',
			'react-dom',
			'react',
		],
	},
})
