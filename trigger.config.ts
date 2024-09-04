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
	dirs: ['app/tasks'],
	build: {
		extensions: [
			// syncEnvVars(async _params => {
			// 	return {
			// 		DATABASE_URL: process.env.DATABASE_URL!,
			// 		ACCELERATE_DATABASE_URL: process.env.ACCELERATE_DATABASE_URL!,
			// 	}
			// }),
			prismaExtension({
				schema: 'prisma/schema.prisma',
				migrate: true,
				directUrlEnvVarName: 'DATABASE_URL',
			}),
		],
	},
})
