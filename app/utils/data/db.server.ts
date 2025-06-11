import {remember} from '@epic-web/remember'
import {neonConfig} from '@neondatabase/serverless'
import {PrismaNeon} from '@prisma/adapter-neon'
import {PrismaClient} from '@prisma/client'
import chalk from 'chalk'
import ws from 'ws'

const prisma = remember('prisma', () => {
	const logThreshold = 20
	neonConfig.webSocketConstructor = ws
	const connectionString = `${process.env.DATABASE_URL}`

	const adapter = new PrismaNeon({
		connectionString,
		connectionTimeoutMillis: 10000,
		idleTimeoutMillis: 30000,
	})
	const client = new PrismaClient({
		adapter,
		log: [
			{level: 'query', emit: 'event'},
			{level: 'error', emit: 'stdout'},
			{level: 'warn', emit: 'stdout'},
		],
	})
	client.$on('query', async e => {
		if (e.duration < logThreshold) return
		const color =
			e.duration < logThreshold * 1.1
				? 'green'
				: e.duration < logThreshold * 1.2
					? 'blue'
					: e.duration < logThreshold * 1.3
						? 'yellow'
						: e.duration < logThreshold * 1.4
							? 'redBright'
							: 'red'
		const dur = chalk[color](`${e.duration}ms`)
		console.info(
			`${chalk.blue('prisma:query')} - ${dur} - ${chalk.yellow(e.query)}`,
		)
	})

	client.$connect()
	return client
})

export {prisma}
