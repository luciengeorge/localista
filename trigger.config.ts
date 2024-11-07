import {prismaExtension} from '@trigger.dev/build/extensions/prisma'
import {defineConfig} from '@trigger.dev/sdk/v3'

export default defineConfig({
	project: 'proj_qmsoqachsngckxkmqqiq',
	logLevel: 'log',
	retries: {
		enabledInDev: false,
		default: {
			maxAttempts: 3,
			minTimeoutInMs: 1000,
			maxTimeoutInMs: 10000,
			factor: 2,
			randomize: true,
		},
	},
	dirs: ['app/tasks'],
	build: {
		extensions: [
			prismaExtension({
				schema: 'prisma/schema.prisma',
				migrate: true,
				directUrlEnvVarName: 'DIRECT_URL',
			}),
		],
		external: ['@appsignal/nodejs'],
	},
})
