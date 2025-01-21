import {EmailAccountType} from '@prisma/client'
import {parse} from 'date-fns'
import {z} from 'zod'
import {sendAppsignalError} from './appsignal.server'
const BASE_URL =
	process.env.NODE_ENV === 'production'
		? 'https://email.localista.ai'
		: 'http://localhost:3000'
const REDIRECT_URL =
	process.env.NODE_ENV === 'production'
		? `https://app.localista.ai/auth/email/callback`
		: 'http://localhost:3001/auth/email/callback'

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
	notifyFrom: z.string().datetime(),
	path: z.string(),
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
	smtpStatus: z.string().nullable().optional(),
	counters: z.object({
		events: z
			.object({
				authenticationSuccess: z.number().int().nonnegative().optional(),
				mailboxReset: z.number().int().nonnegative().optional(),
				mailboxNew: z.number().int().nonnegative().optional(),
				accountInitialized: z.number().int().nonnegative().optional(),
			})
			.optional(),
	}),
	syncFrom: z.string().datetime().nullable().optional(),
})

const AccountInfoGmailSchema = AccountInfoSchema.extend({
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
	type: z.literal(EmailAccountType.gmail),
	app: z.string(),
}).passthrough()

const AccountInfoImapSchema = AccountInfoSchema.extend({
	name: z.string(),
	type: z.literal(EmailAccountType.imap),
	imap: z.object({
		host: z.string(),
		port: z.number().int().positive(),
		secure: z.boolean(),
		disabled: z.boolean(),
		auth: z.object({
			user: z.string(),
			pass: z.string(),
		}),
	}),
	smtp: z.object({
		host: z.string(),
		port: z.number().int().positive(),
		secure: z.boolean(),
		auth: z.object({
			user: z.string(),
			pass: z.string(),
		}),
	}),
}).passthrough()

const AccountInfoOutlookSchema = AccountInfoSchema.extend({
	type: z.literal(EmailAccountType.outlook),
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
}).passthrough()

export const FullAccountInfoSchema = z.discriminatedUnion('type', [
	AccountInfoGmailSchema,
	AccountInfoImapSchema,
	AccountInfoOutlookSchema,
])

const EmailParticipantSchema = z.object({
	name: z.string(),
	address: z.string(),
})

const MessageSentWebhookSchema = z.object({
	account: z.string(),
	event: z.literal('messageSent'),
	date: z.string().datetime(),
	data: z.object({
		messageId: z.string(),
		response: z.string(),
		envelope: z.object({
			from: z.string(),
			to: z.array(z.string()),
		}),
	}),
})

export const NewMessageWebhookSchema = z.object({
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
		inReplyTo: z.string().optional().nullable(),
		headers: z.record(z.string(), z.array(z.string())),
		text: z.object({
			id: z.string(),
			encodedSize: z.object({
				plain: z.number().int().nonnegative().optional(),
				html: z.number().int().nonnegative().optional(),
			}),
			plain: z.string(),
			html: z.string(),
			hasMore: z.boolean(),
			webSafe: z.boolean(),
		}),
		specialUse: z.string(),
		messageSpecialUse: z.string(),
		seemsLikeNew: z.boolean(),
		summary: z
			.object({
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
								try {
									return parse(value, 'yyyy-MM-dd HH:mm:ss', new Date())
								} catch {
									return value
								}
							}),
						type: z.string(),
					}),
				),
				actions: z.array(
					z.object({
						description: z.string(),
					}),
				),
			})
			.optional(),
		riskAssessment: z
			.object({
				risk: z.number(),
				assessment: z.string(),
			})
			.optional(),
	}),
	_route: z.object({
		id: z.string(),
	}),
})

export const MessageUpdatedWebhookSchema = z.object({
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

export const TrackOpenWebhookSchema = z.object({
	serviceUrl: z.string().url(),
	account: z.string(),
	date: z.string().datetime(),
	event: z.literal('trackOpen'),
	data: z.object({
		messageId: z.string(),
		remoteAddress: z.string(),
		userAgent: z.string(),
	}),
	_route: z.object({
		id: z.string(),
	}),
})

export const MessageDeletedWebhookSchema = z.object({
	serviceUrl: z.string().url(),
	account: z.string(),
	date: z.string().datetime(),
	path: z.string(),
	specialUse: z.string(),
	event: z.literal('messageDeleted'),
	data: z.object({
		id: z.string(),
		uid: z.number(),
	}),
	_route: z.object({
		id: z.string(),
	}),
})

const SendEmailSchema = z
	.object({
		response: z.string(),
		messageId: z.string(),
		sendAt: z.string().datetime(),
		queueId: z.string(),
	})
	.or(
		z.object({
			statusCode: z.number().int().positive(),
			error: z.string(),
			message: z.string(),
		}),
	)

const MessageInfoSchema = z.object({
	id: z.string(),
	uid: z.number(),
	emailId: z.string(),
	threadId: z.string(),
	date: z.string().datetime(),
	flags: z.array(z.string()),
	labels: z.array(z.string()),
	size: z.number().nonnegative(),
	subject: z.string().optional(),
	from: EmailParticipantSchema,
	replyTo: z.array(EmailParticipantSchema),
	to: z.array(EmailParticipantSchema),
	cc: z.array(EmailParticipantSchema).optional(),
	bcc: z.array(EmailParticipantSchema).optional(),
	messageId: z.string(),
	text: z.object({
		id: z.string(),
		encodedSize: z.object({
			plain: z.number().int().nonnegative().optional(),
			html: z.number().int().nonnegative().optional(),
		}),
	}),
})

const MessageSearchSchema = z.object({
	total: z.number().int().nonnegative(),
	page: z.number().int().nonnegative(),
	pages: z.number().int().nonnegative(),
	nextPageCursor: z.string().nullable(),
	prevPageCursor: z.string().nullable(),
	messages: z.array(MessageInfoSchema),
})

const MessageDetailsSchema = z.object({
	id: z.string(),
	uid: z.number(),
	path: z.string(),
	emailId: z.string(),
	threadId: z.string(),
	date: z.string().datetime(),
	flags: z.array(z.string()),
	labels: z.array(z.string()),
	size: z.number(),
	from: EmailParticipantSchema,
	replyTo: z.array(EmailParticipantSchema),
	sender: EmailParticipantSchema,
	to: z.array(EmailParticipantSchema),
	messageId: z.string(),
	headers: z.record(z.string(), z.any()),
	text: z.object({
		id: z.string(),
		encodedSize: z.object({
			plain: z.number().int().nonnegative().optional(),
			html: z.number().int().nonnegative().optional(),
		}),
	}),
	specialUse: z.string().optional(),
	messageSpecialUse: z.string().optional(),
})

export const MessageFailedWebhookSchema = z.object({
	account: z.string(),
	date: z.string().datetime(),
	event: z.literal('messageFailed'),
	data: z.object({
		messageId: z.string(),
		queueId: z.string(),
		error: z.string(),
	}),
})

export const MessageBouncedWebhookSchema = z.object({
	account: z.string(),
	date: z.string().datetime(),
	event: z.literal('messageBounced'),
	data: z.object({
		bounceMessage: z.string(),
		recipient: z.string(),
		action: z.string(),
		response: z.object({
			source: z.string(),
			message: z.string(),
			status: z.string(),
		}),
		mta: z.string(),
		queueId: z.string(),
		messageId: z.string(),
	}),
})

export const MessageDeliveryErrorWebhookSchema = z.object({
	serviceUrl: z.string().url(),
	account: z.string(),
	date: z.string().datetime(),
	event: z.literal('messageDeliveryError'),
	data: z.object({
		queueId: z.string(),
		envelope: z.object({
			from: z.string(),
			to: z.array(z.string()),
		}),
		messageId: z.string(),
		error: z.string(),
		errorCode: z.string(),
		smtpResponseCode: z.number().int().positive(),
		job: z.object({
			attemptsMade: z.number().int().positive(),
			attempts: z.number().int().positive(),
			nextAttempt: z.string().datetime(),
		}),
	}),
})

export const TrackClickWebhookSchema = z.object({
	account: z.string(),
	date: z.string().datetime(),
	event: z.literal('trackClick'),
	data: z.object({
		messageId: z.string(),
		url: z.string().url(),
		remoteAddress: z.string(),
		userAgent: z.string(),
	}),
})

export const EmailEngineWebhookSchema = z.discriminatedUnion('event', [
	NewMessageWebhookSchema,
	MessageUpdatedWebhookSchema,
	MessageDeletedWebhookSchema,
	TrackOpenWebhookSchema,
	MessageSentWebhookSchema,
	MessageFailedWebhookSchema,
	MessageBouncedWebhookSchema,
	MessageDeliveryErrorWebhookSchema,
	TrackClickWebhookSchema,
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

		if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`)

		const data = await response.json()
		const result = AuthenticationFormLinkSchema.safeParse(data)

		if (!result.success) throw new Error(JSON.stringify(result.error))

		return result.data
	} catch (error) {
		sendAppsignalError(error)
		return {url: null}
	}
}

export async function fetchAccount(accountId: string) {
	try {
		const response = await fetch(`${BASE_URL}/v1/account/${accountId}`, {
			headers: {
				Authorization: `Bearer ${process.env.EMAIL_ENGINE_TOKEN}`,
				'Content-Type': 'application/json',
				Accept: 'application/json',
			},
		})
		const data = await response.json()
		const result = FullAccountInfoSchema.safeParse(data)

		if (!result.success) throw new Error(JSON.stringify(result.error))

		return result.data
	} catch (error) {
		sendAppsignalError(error)
		return null
	}
}

export async function sendEmail({
	accountId,
	from,
	to,
	subject,
	text,
	html,
	previewText,
	attachments,
	headers,
}: {
	accountId: string
	from: z.infer<typeof EmailParticipantSchema>
	to: z.infer<typeof EmailParticipantSchema>
	subject?: string
	text: string
	html: string
	previewText?: string
	attachments?: {
		filename?: string
		content: string
		contentType?: string
		contentDisposition?: 'attachment' | 'inline'
		cid?: string
		encoding?: 'base64'
		reference?: boolean
	}[]
	headers?: Record<string, string>
}) {
	try {
		const hasCalendarAttachment = attachments?.some(att =>
			att.contentType?.includes('text/calendar'),
		)

		const emailHeaders = {
			'X-Auto-Response-Suppress': 'OOF',
			...headers,
			...(hasCalendarAttachment
				? {
						'Content-Type': 'multipart/mixed; boundary="----=_Part_0"',
						'Content-Class': 'urn:content-classes:calendarmessage',
						'X-MS-Exchange-CalendarItemType': 'IPM.Schedule.Meeting.Request',
						'X-Microsoft-CDO-TotalWork': '0',
						'X-Microsoft-CDO-BusyStatus': 'BUSY',
						'X-Microsoft-CDO-Importance': '1',
						'X-Microsoft-CDO-InstType': '0',
						'X-Microsoft-Disallow-Counter': 'TRUE',
					}
				: {}),
		}

		const response = await fetch(`${BASE_URL}/v1/account/${accountId}/submit`, {
			method: 'POST',
			headers: {
				Authorization: `Bearer ${process.env.EMAIL_ENGINE_TOKEN}`,
				'Content-Type': 'application/json',
				Accept: 'application/json',
			},
			body: JSON.stringify({
				from,
				to: [to],
				subject,
				text,
				html,
				previewText,
				trackOpens: true,
				trackClicks: true,
				attachments: attachments?.map(att => ({
					...att,
					contentType: att.contentType?.includes('text/calendar')
						? 'text/calendar; method=REQUEST; charset=UTF-8'
						: att.contentType,
				})),
				headers: emailHeaders,
			}),
		})

		const data = await response.json()
		const result = SendEmailSchema.parse(data)

		return result
	} catch (error) {
		console.error({error})
		sendAppsignalError(error)
		return {
			error: 'Something went wrong',
			message: 'Failed to send email',
			statusCode: 500,
		} as const
	}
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
	try {
		const data = await response.json()
		const result = DeleteAccountSchema.safeParse(data)
		if (!result.success) throw new Error(JSON.stringify(result.error))
		return result.data
	} catch (error) {
		sendAppsignalError(error)
		return {account: providerId, deleted: false}
	}
}

export async function searchMessages({
	accountId,
	messageId,
}: {
	accountId: string
	messageId: string
}) {
	try {
		const searchParams = new URLSearchParams({
			path: '\\All',
		})

		const response = await fetch(
			`${BASE_URL}/v1/account/${accountId}/search?${searchParams.toString()}`,
			{
				method: 'POST',
				headers: {
					Authorization: `Bearer ${process.env.EMAIL_ENGINE_TOKEN}`,
					'Content-Type': 'application/json',
					Accept: 'application/json',
				},
				body: JSON.stringify({
					search: {
						header: {
							'Message-ID': messageId,
						},
					},
				}),
			},
		)
		if (!response.ok) throw new Error(JSON.stringify(response))

		const data = await response.json()
		const parsedData = MessageSearchSchema.parse(data)
		return parsedData
	} catch (error) {
		console.error('email_engine searchMessages() error:', error)
		sendAppsignalError(error)
		return {messages: [], total: 0, page: 0, pages: 0}
	}
}

export async function getEmailInfo({
	messageId,
	accountId,
}: {
	messageId: string
	accountId: string
}) {
	try {
		const response = await fetch(
			`${BASE_URL}/v1/account/${accountId}/message/${messageId}`,
			{
				headers: {
					Authorization: `Bearer ${process.env.EMAIL_ENGINE_TOKEN}`,
				},
			},
		)
		if (!response.ok) throw new Error(JSON.stringify(response))

		const data = await response.json()
		const parsedData = MessageDetailsSchema.safeParse(data)
		if (!parsedData.success) {
			return null
		}
		return parsedData.data
	} catch (error) {
		console.error('email_engine searchMessages() error:', error)
		sendAppsignalError(error)
		return null
	}
}
