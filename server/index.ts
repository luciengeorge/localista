import {createRequestHandler} from '@remix-run/express'
import {type ServerBuild} from '@remix-run/node'
import {ip as ipAddress} from 'address'
import chalk from 'chalk'
import closeWithGrace from 'close-with-grace'
import cluster from 'cluster'
import compression from 'compression'
import crypto from 'crypto'
import express from 'express'
import rateLimit from 'express-rate-limit'
import getPort, {portNumbers} from 'get-port'
import helmet from 'helmet'
import morgan from 'morgan'
import os from 'os'

const MODE = process.env.NODE_ENV ?? 'development'
const IS_PROD = MODE === 'production'
const IS_DEV = MODE === 'development'

const numCPUs = os.cpus().length
const numProcesses = Number(process.env.WEB_CONCURRENCY || numCPUs)

if (cluster.isPrimary) {
	console.log(`Primary ${process.pid} is running`)

	// Fork workers.
	for (let i = 0; i < numProcesses; i++) {
		cluster.fork()
	}

	cluster.on('exit', (worker, code, signal) => {
		console.log(`Worker ${worker.process.pid} died`)
		// Optionally restart the worker
		cluster.fork()
	})
} else {
	// Worker processes
	startServer()
}

async function startServer() {
	if (IS_PROD && process.env.SENTRY_DSN) {
		void import('../instrumentation.server.mjs').then(({init}) => init())
	}

	const viteDevServer = IS_PROD
		? undefined
		: await import('vite').then(vite =>
				vite.createServer({
					server: {middlewareMode: true},
				}),
			)

	const app = express()

	const getHost = (req: {get: (key: string) => string | undefined}) =>
		req.get('X-Forwarded-Host') ?? req.get('host') ?? ''

	app.set('trust proxy', true)

	app.use((req, res, next) => {
		const proto = req.get('X-Forwarded-Proto')
		const host = getHost(req)
		if (proto === 'http') {
			res.set('X-Forwarded-Proto', 'https')
			res.redirect(`https://${host}${req.originalUrl}`)
			return
		}
		next()
	})

	// No ending slashes for SEO reasons
	app.get('*', (req, res, next) => {
		if (
			(req.path.endsWith('/') || req.path.endsWith('+')) &&
			req.path.length > 1
		) {
			const query = req.url.slice(req.path.length)
			const safepath = req.path.slice(0, -1).replace(/\/+/g, '/')
			res.redirect(302, safepath + query)
		} else {
			next()
		}
	})

	app.use(compression())

	app.disable('x-powered-by')

	if (viteDevServer) {
		app.use(viteDevServer.middlewares)
	} else {
		app.use(
			'/assets',
			express.static('build/client/assets', {immutable: true, maxAge: '1y'}),
		)

		app.use(express.static('build/client', {maxAge: '1h'}))
	}

	app.get(['/img/*', '/favicons/*'], (_req, res) => {
		return res.status(404).send('Not found')
	})

	morgan.token('url', req => decodeURIComponent(req.url ?? ''))
	app.use(
		morgan('dev', {
			skip: (req, res) =>
				res.statusCode === 200 &&
				(req.url?.startsWith('/resources/note-images') ||
					req.url?.startsWith('/resources/user-images') ||
					req.url?.startsWith('/resources/healthcheck')),
		}),
	)

	app.use((_, res, next) => {
		res.locals.cspNonce = crypto.randomBytes(16).toString('hex')
		next()
	})

	app.use(
		helmet({
			xPoweredBy: false,
			referrerPolicy: {policy: 'same-origin'},
			crossOriginEmbedderPolicy: false,
			strictTransportSecurity: {
				maxAge: 60 * 60 * 24 * 365 * 100,
				includeSubDomains: true,
				preload: true,
			},
			xContentTypeOptions: true,
			xXssProtection: true,
			contentSecurityPolicy: {
				directives: {
					'connect-src': [
						...(MODE === 'development' ? ['ws:'] : []),
						"'self'",
						'https://*.amplitude.com',
						'https://*.ingest.de.sentry.io',
						...(MODE === 'development'
							? [
									'ws:',
									'wss:',
									'https:',
									'http:',
									'https://*.ngrok.app',
									'wss://*.ngrok.app',
								]
							: []),
					].filter(Boolean),
					'default-src': ["'self'"],
					'script-src': [
						"'self'",
						'https://*.amplitude.com',
						...(MODE === 'development' ? ["'unsafe-eval'"] : []),
						// @ts-expect-error
						(_req, res) => `'nonce-${res.locals.cspNonce}'`,
					],
					'script-src-elem': [
						"'self'",
						"'strict-dynamic'",
						...(MODE === 'development' ? ["'unsafe-eval'"] : []),
						// @ts-expect-error
						(_req, res) => `'nonce-${res.locals.cspNonce}'`,
					],
					'style-src': [
						"'self'",
						"'unsafe-inline'",
						'https://fonts.googleapis.com',
					],
					'img-src': [
						"'self'",
						'data:',
						process.env.NODE_ENV === 'production'
							? 'https://*.localista.ai'
							: 'http://localhost:3000',
						'https://flagcdn.com',
						'*',
					],
					'font-src': [
						"'self'",
						"'unsafe-inline'",
						'https://fonts.gstatic.com',
					],
					'frame-src': [
						"'self'",
						'https://www.google.com/',
						'https://editor.unlayer.com/',
					],
					'media-src': ["'self'"],
					'form-action': ["'self'", 'https://*.instagram.com'],
					'worker-src': ["'self'", 'blob:'],
				},
			},
		}),
	)

	// Rate limiting configurations
	const maxMultiple =
		!IS_PROD || process.env.PLAYWRIGHT_TEST_BASE_URL ? 10000 : 1
	const rateLimitDefault = {
		windowMs: 60 * 1000,
		max: 1000 * maxMultiple,
		standardHeaders: true,
		legacyHeaders: false,
		validate: {trustProxy: false},
		keyGenerator: (req: express.Request) => {
			return `${req.ip}`
		},
	}

	const strongestRateLimit = rateLimit({
		...rateLimitDefault,
		windowMs: 60 * 1000,
		max: 10 * maxMultiple,
	})

	const strongRateLimit = rateLimit({
		...rateLimitDefault,
		windowMs: 60 * 1000,
		max: 100 * maxMultiple,
	})

	const generalRateLimit = rateLimit(rateLimitDefault)
	app.use((req, res, next) => {
		const strongPaths = [
			'/login',
			'/logout',
			'/signup',
			'/verify',
			'/admin',
			'/onboarding',
			'/forgot-password',
			'/reset-password',
			'/settings/profile',
			'/resources/login',
			'/resources/verify',
		]
		if (req.method !== 'GET' && req.method !== 'HEAD') {
			if (strongPaths.some(p => req.path.includes(p))) {
				return strongestRateLimit(req, res, next)
			}
			return strongRateLimit(req, res, next)
		}

		if (req.path.includes('/verify')) {
			return strongestRateLimit(req, res, next)
		}

		return generalRateLimit(req, res, next)
	})

	const getBuild = async (): Promise<ServerBuild> => {
		if (viteDevServer) {
			return viteDevServer.ssrLoadModule('virtual:remix/server-build') as any
		}
		// @ts-ignore (this file may or may not exist yet)
		return import('../build/server/index.js') as Promise<ServerBuild>
	}

	app.all(
		'*',
		createRequestHandler({
			getLoadContext: (_: any, res: any) => ({
				cspNonce: res.locals.cspNonce,
				serverBuild: getBuild(),
			}),
			mode: MODE,
			build: getBuild,
		}),
	)

	const desiredPort = Number(process.env.PORT || 3000)
	const portToUse = await getPort({
		port: portNumbers(desiredPort, desiredPort + 100),
	})
	const portAvailable = desiredPort === portToUse
	if (!portAvailable && !IS_DEV) {
		console.log(`⚠️ Port ${desiredPort} is not available.`)
		process.exit(1)
	}

	const server = app.listen(portToUse, () => {
		if (!portAvailable) {
			console.warn(
				chalk.yellow(
					`⚠️  Port ${desiredPort} is not available, using ${portToUse} instead.`,
				),
			)
		}

		const localUrl = `http://localhost:${portToUse}`
		let lanUrl: string | null = null
		const localIp = ipAddress() ?? 'Unknown'
		if (/^10[.]|^172[.](1[6-9]|2[0-9]|3[0-1])[.]|^192[.]168[.]/.test(localIp)) {
			lanUrl = `http://${localIp}:${portToUse}`
		}

		console.log(
			`
${chalk.bold('Local:')}            ${chalk.cyan(localUrl)}
${lanUrl ? `${chalk.bold('On Your Network:')}  ${chalk.cyan(lanUrl)}` : ''}
${chalk.bold('Press Ctrl+C to stop')}
      `.trim(),
		)
	})

	closeWithGrace(async () => {
		await new Promise((resolve, reject) => {
			server.close(e => (e ? reject(e) : resolve('ok')))
		})
	})
}
