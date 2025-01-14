// import {configure, runs} from '@trigger.dev/sdk/v3'
import {EmailAccountType} from '@prisma/client'
import {configure} from '@trigger.dev/sdk/v3'
import {parse} from 'date-fns'
import {z} from 'zod'

configure({
	accessToken: process.env.TRIGGER_SECRET_KEY,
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
			plain: z.number().nonnegative(),
			html: z.number().nonnegative(),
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

const MessagesSchema = z.array(
	z.object({
		id: z.string(),
		uid: z.number(),
		threadId: z.string(),
		flags: z.array(z.string()),
		labels: z.array(z.string()),
		size: z.number(),
		emailId: z.string(),
		messageId: z.string(),
		subject: z.string().optional(),
		date: z.string().datetime(),
		to: z.array(
			z.object({
				name: z.string(),
				address: z.string(),
			}),
		),
		replyTo: z.array(
			z.object({
				name: z.string(),
				address: z.string(),
			}),
		),
		from: z.object({
			name: z.string(),
			address: z.string(),
		}),
		text: z.object({
			id: z.string(),
			encodedSize: z.object({
				plain: z.number(),
				html: z.number(),
			}),
		}),
	}),
)

const ResponseSchema = z.object({
	page: z.number(),
	nextPageCursor: z.string().nullable().optional(),
	total: z.number(),
	subject: z.string().optional(),
	messages: MessagesSchema,
})

async function fetchMessages({
	cursor = null,
	messages = [],
}: {
	cursor?: string | null
	messages?: z.infer<typeof ResponseSchema>['messages']
}) {
	const searchParams = new URLSearchParams({
		path: '\\All',
	})
	if (cursor) {
		searchParams.set('cursor', cursor)
	}
	const response = await fetch(
		`https://email.localista.ai/v1/account/ptlm8xi4wf5jjtko/search?${searchParams.toString()}`,
		{
			method: 'POST',
			headers: {
				Authorization: `Bearer 88b1dd8afa712f0346a324598dd08ca768aa9a3667203c5645f641308ca03c53`,
				'Content-Type': 'application/json',
				Accept: 'application/json',
			},
			body: JSON.stringify({
				search: {
					from: 'parysatis@harmonyhomes.io',
					sentSince: '2025-01-13T00:00:00.000Z',
					subject: 'Rendez-vous demain - Harmony Night',
				},
			}),
		},
	)

	const emails = await response.json()
	const parsed = ResponseSchema.parse(emails)
	console.log(`fetched page: ${parsed.page}`)
	messages = [...messages, ...parsed.messages]
	if (parsed.nextPageCursor) {
		return await fetchMessages({cursor: parsed.nextPageCursor, messages})
	}
	const results = messages.flat(Infinity)
	const emailsSent: Record<string, number> = {}
	for (const result of results) {
		if (emailsSent[result.to[0].address]) {
			emailsSent[result.to[0].address] = emailsSent[result.to[0].address] + 1
		} else {
			emailsSent[result.to[0].address] = 1
		}
	}
	console.log(results.map(result => result.to[0].address))
	console.log(JSON.stringify(emailsSent, null, 2))
	return emailsSent
}

export async function getEmailInfo({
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
			`https://email.localista.ai/v1/account/${accountId}/search?${searchParams.toString()}`,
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
		if (!response.ok) {
			return {messages: [], total: 0, page: 0, pages: 0}
		}
		const data = await response.json()
		return MessageSearchSchema.parse(data)
	} catch (error) {
		return {messages: [], total: 0, page: 0, pages: 0}
	}
}

export async function fetchAccount(accountId: string) {
	const response = await fetch(
		`https://email.localista.ai/v1/account/${accountId}`,
		{
			headers: {
				Authorization: `Bearer ${process.env.EMAIL_ENGINE_TOKEN}`,
				'Content-Type': 'application/json',
				Accept: 'application/json',
			},
		},
	)
	const data = await response.json()
	const result = FullAccountInfoSchema.safeParse(data)

	if (result.success) {
		return result.data
	}
	return null
}

// async function saveEmailToDb({
// 	messageId,
// 	accountId,
// 	userId,
// 	test = false,
// }: {
// 	messageId: string
// 	accountId: string
// 	userId: string
// 	test?: boolean
// }) {
// 	try {
// 		const response = await getEmailInfo({messageId, accountId})
// 		const email = response.messages[0]

// 		if (!email) {
// 			throw new Error(`Failed retrieving email with id ${messageId}`)
// 		}

// 		const emailAccount = await prisma.emailAccount.findFirst({
// 			where: {accountId: 'ptlm8xi4wf5jjtko'},
// 		})
// 		if (!emailAccount) {
// 			throw new Error(`Failed retrieving email account with id ${accountId}`)
// 		}

// 		const emailRecord = await prisma.email.upsert({
// 			where: {
// 				messageId: email.messageId,
// 			},
// 			create: {
// 				emailEngineId: email.id,
// 				uid: email.uid,
// 				emailId: email.emailId,
// 				threadId: email.threadId,
// 				sentAt: email.date,
// 				subject: email.subject,
// 				from: email.from,
// 				replyTo: email.replyTo,
// 				to: email.to,
// 				cc: email.cc,
// 				bcc: email.bcc,
// 				messageId: email.messageId,
// 				textId: email.text.id,
// 				emailAccountId: emailAccount.id,
// 				test,
// 			},
// 			update: {
// 				emailEngineId: email.id,
// 				uid: email.uid,
// 				emailId: email.emailId,
// 				threadId: email.threadId,
// 				sentAt: email.date,
// 				subject: email.subject,
// 				from: email.from,
// 				replyTo: email.replyTo,
// 				to: email.to,
// 				cc: email.cc,
// 				bcc: email.bcc,
// 				textId: email.text.id,
// 				emailAccountId: emailAccount.id,
// 				test,
// 			},
// 			select: {id: true},
// 		})

// 		return emailRecord
// 	} catch (error) {
// 		throw new Error('Failed to save email to database', {cause: error})
// 	}
// }

// async function updateCommunications() {
// 	const clientId = 'cm4cw7v4k000nryg9ivwowqiz'
// 	const userId = 'cm4cw7v5c000pryg9dlbwbknw'
// 	const event = await prisma.event.findUnique({
// 		where: {id: 'cm4cwd8wt0036e2uni4zk4o42'},
// 		select: {
// 			id: true,
// 			title: true,
// 			description: true,
// 			startDate: true,
// 			endDate: true,
// 			externalLandingPageUrl: true,
// 			cancelledAt: true,
// 			timezone: true,
// 			client: {
// 				select: {
// 					slug: true,
// 					defaultEmailAccount: {
// 						select: {
// 							id: true,
// 							accountId: true,
// 							email: true,
// 							user: {select: {firstName: true, lastName: true}},
// 						},
// 					},
// 				},
// 			},
// 			address: {
// 				select: {
// 					street: true,
// 					street2: true,
// 					city: true,
// 					state: true,
// 					postalCode: true,
// 					country: true,
// 				},
// 			},
// 		},
// 	})
// 	if (!event) {
// 		console.log('no event found')
// 		return
// 	}

// 	await fetchMessages({})
// 	const messages = MessagesSchema.parse(
// 		JSON.parse(fs.readFileSync('messages.json', 'utf8')),
// 	)
// 	for (const [index, message] of messages.entries()) {
// 		console.log(`============ ${index + 1} of ${messages.length} ============`)
// 		console.log(message.messageId)
// 		const guest = await prisma.guest.findFirst({
// 			where: {
// 				eventId: event.id,
// 				contact: {
// 					email: message.to[0].address,
// 					clientId,
// 				},
// 			},
// 			select: {
// 				id: true,
// 				token: true,
// 				contact: {
// 					select: {
// 						firstName: true,
// 						lastName: true,
// 					},
// 				},
// 			},
// 		})
// 		console.log({guestId: guest?.id})
// 		const template = await prisma.template.findFirst({
// 			where: {
// 				eventId: event.id,
// 				type: TemplateType.INVITATION,
// 			},
// 			select: {
// 				id: true,
// 			},
// 		})
// 		console.log({templateId: template?.id})
// 		if (!guest || !template) {
// 			if (!guest && !template) {
// 				console.log('no guest or template found')
// 			} else if (!guest) {
// 				console.log('no guest found')
// 			} else if (!template) {
// 				console.log('no template found')
// 			}
// 			continue
// 		}
// 		const communication = await prisma.communication.findFirst({
// 			where: {
// 				guestId: guest.id,
// 				templateId: template.id,
// 			},
// 			select: {
// 				id: true,
// 				rawBody: true,
// 				subject: true,
// 				previewText: true,
// 				messageId: true,
// 				template: {
// 					select: {
// 						id: true,
// 						type: true,
// 						subject: true,
// 						previewText: true,
// 						rawBody: true,
// 					},
// 				},
// 			},
// 		})
// 		console.log({communicationId: communication?.id})
// 		if (!communication) {
// 			console.log('no communication found')
// 			continue
// 		}
// 		if (communication.messageId) {
// 			console.log(
// 				'communication already has messageId',
// 				communication.messageId,
// 			)
// 			continue
// 		}
// 		const communicationTemplate = communication?.template
// 		console.log({communicationTemplateId: communicationTemplate?.id})
// 		if (!communicationTemplate) {
// 			console.log('no template found')
// 			continue
// 		}
// 		const templateBody = (communication.rawBody ||
// 			communicationTemplate.rawBody ||
// 			{}) as JSONContent
// 		const maily = new Maily(templateBody)
// 		const startDate = toZonedTime(event.startDate, event.timezone)
// 		const endDate = toZonedTime(event.endDate, event.timezone)
// 		maily.setVariableValues({
// 			firstName: guest.contact.firstName,
// 			lastName: guest.contact.lastName,
// 			eventName: event.title,
// 			eventDescription: convert(event.description || ''),
// 			eventStartDate: format(startDate, 'EEEE, MMMM d, yyyy'),
// 			eventEndDate: format(endDate, 'EEEE, MMMM d, yyyy'),
// 			eventStartTime: format(startDate, 'hh:mm aaa'),
// 			eventEndTime: format(endDate, 'hh:mm aaa'),
// 			eventLocation: event.address ? formatAddress(event.address) : 'TBD',
// 			eventLink: getEventPublicUrl({
// 				eventId: event.id,
// 				clientSlug: event.client.slug,
// 				token: guest.token,
// 				externalUrl: event.externalLandingPageUrl,
// 			}),
// 		})
// 		const renderedHtml = await maily.render()
// 		const result = await saveEmailToDb({
// 			messageId: message.messageId,
// 			accountId: 'ptlm8xi4wf5jjtko',
// 			userId,
// 		})
// 		console.log(result)

// 		try {
// 			await prisma.communication.update({
// 				where: {
// 					id: communication.id,
// 				},
// 				data: {
// 					messageId: result.id,
// 					body: renderedHtml,
// 					rawBody:
// 						communication.rawBody || communicationTemplate.rawBody || undefined,
// 					subject: communication.subject || communicationTemplate.subject,
// 					previewText:
// 						communication.previewText || communicationTemplate.previewText,
// 				},
// 			})
// 			console.log('updated communication', communication.id)
// 		} catch (error) {
// 			console.log('error updating communication', error)
// 		}
// 	}
// }
fetchMessages({})
