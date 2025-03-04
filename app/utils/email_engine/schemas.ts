import {EmailAccountType} from '@prisma/client'
import {z} from 'zod'

export const AuthenticationFormLinkSchema = z.object({
	url: z.string().url(),
})

export const DeleteAccountSchema = z.object({
	account: z.string(),
	deleted: z.boolean(),
})

const AccountInfoSchema = z
	.object({
		account: z.string(),
		email: z.string().email(),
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
		syncFrom: z.string().datetime().nullable().optional(),
		lastError: z
			.object({
				response: z.string().optional(),
				serverResponseCode: z.string(),
				tokenRequest: z
					.object({
						url: z.string(),
						method: z.string(),
						grant: z.string(),
						provider: z.string(),
						status: z.number(),
						clientId: z.string(),
						scopes: z.array(z.string()),
						response: z.object({
							error: z.string(),
							error_description: z.string(),
						}),
						userFlag: z.object({
							message: z.string(),
							description: z.string(),
						}),
					})
					.optional(),
			})
			.nullable()
			.optional(),
	})
	.passthrough()

const AccountInfoGmailSchema = AccountInfoSchema.extend({
	oauth2: z.object({
		userFlag: z
			.object({
				message: z.string(),
				description: z.string(),
			})
			.optional(),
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
		userFlag: z
			.object({
				message: z.string(),
				description: z.string(),
			})
			.optional(),
		provider: z.string(),
		accessToken: z.string(),
		refreshToken: z.string(),
		expires: z.string().datetime(),
		scope: z.array(z.string()),
		tokenType: z.string(),
		auth: z.object({
			user: z.string().email(),
		}),
		generated: z.string().datetime().optional(),
		refreshTokenGenerated: z.string().datetime().optional(),
	}),
}).passthrough()

export const FullAccountInfoSchema = z.discriminatedUnion('type', [
	AccountInfoGmailSchema,
	AccountInfoImapSchema,
	AccountInfoOutlookSchema,
])

export const EmailParticipantSchema = z.object({
	name: z.string(),
	address: z.string(),
})

const MessageSentWebhookSchema = z.object({
	serviceUrl: z.string().url(),
	account: z.string(),
	event: z.literal('messageSent'),
	date: z.string().datetime(),
	data: z.object({
		messageId: z.string(),
		originalMessageId: z.string(),
		queueId: z.string(),
	}),
	_route: z.object({
		id: z.string(),
	}),
})

const MessageAttachmentsSchema = z
	.array(
		z.object({
			id: z.string(),
			contentType: z.string(),
			encodedSize: z.number(),
			embedded: z.boolean(),
			inline: z.boolean(),
			filename: z.string(),
			contentId: z.string(),
		}),
	)
	.optional()

export const NewMessageWebhookSchema = z.object({
	serviceUrl: z.string().url(),
	account: z.string(),
	date: z.string().datetime(),
	path: z.string(),
	specialUse: z.string(),
	event: z.literal('messageNew'),
	data: z.object({
		id: z.string(),
		uid: z.number().optional(),
		emailId: z.string(),
		threadId: z.string(),
		date: z.string().datetime(),
		flags: z.array(z.string()),
		labels: z.array(z.string()),
		category: z.string().optional(),
		unseen: z.boolean().optional(),
		size: z.number(),
		subject: z.string().optional(),
		from: EmailParticipantSchema,
		replyTo: z.array(EmailParticipantSchema).optional(),
		sender: EmailParticipantSchema.optional(),
		to: z.array(EmailParticipantSchema),
		cc: z.array(EmailParticipantSchema).optional(),
		bcc: z.array(EmailParticipantSchema).optional(),
		attachments: MessageAttachmentsSchema,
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
		preview: z.string().optional(),
		specialUse: z.string().optional(),
		messageSpecialUse: z.string(),
		seemsLikeNew: z.boolean(),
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
		threadId: z.string(),
		changes: z.object({
			flags: z
				.object({
					added: z.array(z.string()),
					value: z.array(z.string()),
				})
				.optional(),
			labels: z
				.object({
					deleted: z.array(z.string()).optional(),
					value: z.array(z.string()).optional(),
				})
				.optional(),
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

export const SendEmailSchema = z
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
	uid: z.number().optional(),
	path: z.string().optional(),
	preview: z.string().optional(),
	emailId: z.string(),
	threadId: z.string(),
	date: z.string().datetime(),
	flags: z.array(z.string()),
	labels: z.array(z.string()).optional(),
	size: z.number().nonnegative().optional(),
	subject: z.string().optional(),
	from: EmailParticipantSchema,
	replyTo: z.array(EmailParticipantSchema).optional(),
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

export const MessageSearchSchema = z.object({
	total: z.number().int().nonnegative(),
	page: z.number().int().nonnegative(),
	pages: z.number().int().nonnegative(),
	nextPageCursor: z.string().nullable(),
	prevPageCursor: z.string().nullable(),
	messages: z.array(MessageInfoSchema),
})

export const MessageDetailsSchema = z.object({
	id: z.string(),
	emailId: z.string(),
	threadId: z.string(),
	date: z.string().datetime(),
	flags: z.array(z.string()),
	labels: z.array(z.string()),
	size: z.number(),
	subject: z.string().optional(),
	from: EmailParticipantSchema,
	replyTo: z.array(EmailParticipantSchema).optional(),
	sender: EmailParticipantSchema.optional(),
	to: z.array(EmailParticipantSchema),
	attachments: MessageAttachmentsSchema,
	messageId: z.string(),
	headers: z.record(z.string(), z.any()),
	text: z.object({
		id: z.string(),
		encodedSize: z.object({
			plain: z.number().int().nonnegative().optional(),
			html: z.number().int().nonnegative().optional(),
		}),
	}),
	preview: z.string().optional(),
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

export const AuthenticationSuccessSchema = z.object({
	event: z.literal('authenticationSuccess'),
	serviceUrl: z.string().url(),
	account: z.string(),
	date: z.string().datetime(),
	data: z.object({
		user: z.string(),
	}),
	_route: z.object({
		id: z.string(),
	}),
})

export const AuthenticationErrorSchema = z
	.object({
		event: z.literal('authenticationError'),
	})
	.passthrough()

export const ConnectErrorSchema = z
	.object({
		event: z.literal('connectError'),
	})
	.passthrough()

export const AccountAddedSchema = z.object({
	event: z.literal('accountAdded'),
	serviceUrl: z.string().url(),
	account: z.string(),
	date: z.string().datetime(),
	data: z.object({
		account: z.string(),
	}),
	_route: z.object({
		id: z.string(),
	}),
})

export const AccountInitializedSchema = z.object({
	event: z.literal('accountInitialized'),
	serviceUrl: z.string().url(),
	account: z.string(),
	date: z.string().datetime(),
	data: z.object({
		initialized: z.boolean(),
	}),
	_route: z.object({
		id: z.string(),
	}),
})

export const AccountDeletedSchema = z.object({
	event: z.literal('accountDeleted'),
	serviceUrl: z.string().url(),
	account: z.string(),
	date: z.string().datetime(),
	data: z.object({
		account: z.string(),
	}),
	_route: z.object({
		id: z.string(),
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
	AuthenticationSuccessSchema,
	AuthenticationErrorSchema,
	ConnectErrorSchema,
	AccountAddedSchema,
	AccountInitializedSchema,
	AccountDeletedSchema,
])
