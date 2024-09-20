import {
	additionalFiles,
	additionalPackages,
} from '@trigger.dev/build/extensions/core'
import {prismaExtension} from '@trigger.dev/build/extensions/prisma'
import {defineConfig} from '@trigger.dev/sdk/v3'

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
	triggerDirectories: ['app/tasks'],
	build: {
		extensions: [
			additionalFiles({
				files: ['./prisma/schema.prisma'],
			}),
			additionalPackages({
				packages: ['prisma@5.18.0', '@prisma/client@5.18.0'],
			}),
			prismaExtension({
				schema: 'prisma/schema.prisma',
				migrate: true,
				directUrlEnvVarName: 'DATABASE_URL',
			}),
		],
	},
})
