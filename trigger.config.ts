import type {TriggerConfig} from '@trigger.dev/sdk/v3'

export const config: TriggerConfig = {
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
	dependenciesToBundle: [/.*/],
	additionalFiles: ['./prisma/schema.prisma'],
	additionalPackages: [
		'prisma@5.19.0',
		'@prisma/client@5.19.0',
		'prisma-dbml-generator@0.12.0',
	],
}
