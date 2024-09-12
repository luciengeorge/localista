import {EmailAccountType} from '@prisma/client'
import {json} from '@remix-run/node'
import {parse} from 'date-fns'
import {z} from 'zod'
const BASE_URL =
	process.env.NODE_ENV === 'production'
		? 'https://email.localista.ai'
		: 'http://localhost:3000'
const REDIRECT_URL =
	process.env.NODE_ENV === 'production'
		? 'https://email.localista.ai/integrations/email'
		: 'http://localhost:3001/integrations/email'

const AuthenticationFormLinkSchema = z.object({
	url: z.string().url(),
})

const DeleteAccountSchema = z.object({
	account: z.string(),
	deleted: z.boolean(),
})

const AccountInfoSchema = z.object({
	account: z.string(),
	email: z.string().email(),
	copy: z.boolean(),
	notifyFrom: z.string().datetime(),
	path: z.string(),
	oauth2: z.object({
		provider: z.string(),
		accessToken: z.string(),
		refreshToken: z.string(),
		expires: z.string().datetime(),
		scope: z.array(z.string()),
		tokenType: z.string(),
		auth: z.object({
			user: z.string().email(),
		}),
	}),
	state: z.enum([
		'init',
		'syncing',
		'connecting',
		'connected',
		'authenticationError',
		'connectError',
		'unset',
		'disconnected',
	]),
	connections: z.number().int().positive(),
	logs: z.boolean(),
	syncFrom: z.string().datetime().nullable().optional(),
	lastError: z.any().nullable().optional(),
	smtpStatus: z.string().nullable().optional(),
	type: z.nativeEnum(EmailAccountType),
	app: z.string(),
	syncTime: z.string().datetime().nullable().optional(),
	counters: z.object({
		events: z
			.object({
				authenticationSuccess: z.number().int().nonnegative(),
				mailboxReset: z.number().int().nonnegative(),
				mailboxNew: z.number().int().nonnegative(),
				accountInitialized: z.number().int().nonnegative(),
			})
			.optional(),
	}),
})

const EmailParticipantSchema = z.object({
	name: z.string(),
	address: z.string().email(),
})

const NewMessageWebhookSchema = z.object({
	serviceUrl: z.string().url(),
	account: z.string(),
	path: z.string(),
	specialUse: z.string(),
	event: z.literal('messageNew'),
	data: z.object({
		id: z.string(),
		uid: z.number(),
		path: z.string(),
		emailId: z.string(),
		threadId: z.string(),
		date: z.string().datetime(),
		flags: z.array(z.string()),
		labels: z.array(z.string()),
		unseen: z.boolean(),
		size: z.number(),
		subject: z.string().optional(),
		from: EmailParticipantSchema,
		replyTo: z.array(EmailParticipantSchema),
		sender: EmailParticipantSchema,
		to: z.array(EmailParticipantSchema),
		cc: z.array(EmailParticipantSchema).optional(),
		bcc: z.array(EmailParticipantSchema).optional(),
		messageId: z.string(),
		headers: z.record(z.string(), z.array(z.string())),
		text: z.object({
			id: z.string(),
			encodedSize: z.object({
				plain: z.number().int().positive(),
				html: z.number().int().positive(),
			}),
			plain: z.string(),
			html: z.string(),
			hasMore: z.boolean(),
			webSafe: z.boolean(),
		}),
		specialUse: z.string(),
		messageSpecialUse: z.string(),
		seemsLikeNew: z.boolean(),
		summary: z.object({
			id: z.string(),
			tokens: z.number(),
			model: z.string(),
			sentiment: z.string(),
			summary: z.string(),
			shouldReply: z.boolean(),
			events: z.array(
				z.object({
					description: z.string(),
					location: z.string(),
					startTime: z
						.string()
						.optional()
						.refine(value => {
							if (!value) {
								return value
							}
							parse(value, 'yyyy-MM-dd HH:mm:ss', new Date())
						}),
					type: z.string(),
				}),
			),
			actions: z.array(
				z.object({
					description: z.string(),
				}),
			),
		}),
		riskAssessment: z.object({
			risk: z.number(),
			assessment: z.string(),
		}),
	}),
	_route: z.object({
		id: z.string(),
	}),
})

const MessageUpdatedWebhookSchema = z.object({
	serviceUrl: z.string().url(),
	account: z.string(),
	date: z.string().datetime(),
	path: z.string(),
	specialUse: z.string(),
	event: z.literal('messageUpdated'),
	data: z.object({
		id: z.string(),
		uid: z.number(),
		changes: z.object({
			flags: z.object({
				added: z.array(z.string()),
				value: z.array(z.string()),
			}),
		}),
	}),
	_route: z.object({
		id: z.string(),
	}),
})

const EmailEngineWebhookSchema = z.union([
	NewMessageWebhookSchema,
	MessageUpdatedWebhookSchema,
])

export async function generateAuthenticationLink() {
	try {
		const response = await fetch(`${BASE_URL}/v1/authentication/form`, {
			method: 'POST',
			headers: {
				Authorization: `Bearer ${process.env.EMAIL_ENGINE_TOKEN}`,
				'Content-Type': 'application/json',
				Accept: 'application/json',
			},
			body: JSON.stringify({redirectUrl: REDIRECT_URL}),
		})

		if (!response.ok) {
			throw new Error(`HTTP error! status: ${response.status}`)
		}

		const data = await response.json()
		const result = AuthenticationFormLinkSchema.safeParse(data)
		if (result.success) {
			return result.data
		}
		return {url: null}
	} catch (error) {
		console.error('Error generating authentication link:', error)
		return {url: null}
	}
}

export async function fetchAccount(accountId: string) {
	const response = await fetch(`${BASE_URL}/v1/account/${accountId}`, {
		headers: {
			Authorization: `Bearer ${process.env.EMAIL_ENGINE_TOKEN}`,
			'Content-Type': 'application/json',
			Accept: 'application/json',
		},
	})
	const data = await response.json()
	const result = AccountInfoSchema.safeParse(data)
	if (result.success) {
		return result.data
	}
	return null
}

export async function handleNewMessage(
	data: z.infer<typeof NewMessageWebhookSchema>,
) {}

export async function handleMessageUpdated(
	data: z.infer<typeof MessageUpdatedWebhookSchema>,
) {}

export async function sendEmail() {}

export async function handleEmailWebhook(request: Request) {
	const data = await request.json()
	const result = EmailEngineWebhookSchema.safeParse(data)
	console.log(JSON.stringify(data))
	if (!result.success) {
		console.error(result.error.errors)
		return json({status: 'error', errors: result.error.errors} as const, {
			status: 400,
		})
	}
	switch (result.data.event) {
		case 'messageNew':
			await handleNewMessage(result.data)
			break
		case 'messageUpdated':
			await handleMessageUpdated(result.data)
			break
		default:
			return json({status: 'error', errors: ['Invalid event']} as const, {
				status: 400,
			})
	}

	return json(data)
}

export async function deleteAccount(providerId: string) {
	const response = await fetch(`${BASE_URL}/v1/account/${providerId}`, {
		method: 'DELETE',
		headers: {
			Authorization: `Bearer ${process.env.EMAIL_ENGINE_TOKEN}`,
			'Content-Type': 'application/json',
			Accept: 'application/json',
		},
	})
	const data = await response.json()
	const result = DeleteAccountSchema.safeParse(data)
	if (result.success) {
		return result.data
	}
	return {account: providerId, deleted: false}
}
