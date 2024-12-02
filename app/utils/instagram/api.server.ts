import {type Connection} from '@prisma/client'
import {type Session} from '@remix-run/node'
import {add} from 'date-fns'
import ky, {type KyInstance} from 'ky'
import {z} from 'zod'
import {INSTAGRAM_PROVIDER_NAME} from '~/components/provider_connection_form'
import {PROD_DOMAIN} from '~/root'
import {authenticator} from '../auth.server'
import {prisma} from '../db.server'
import {
	type InstagramAppUserSchema,
	type InstagramUserSchema,
	type LongLivedAccessTokenSchema,
} from '../providers/instagram.server'
import {type Api} from '../providers/provider'
import {type InstagramFields} from '../strategies/instagram.server'

export const INSTAGRAM_REDIRECT_URI =
	process.env.NODE_ENV === 'production'
		? `${PROD_DOMAIN}/auth/instagram/callback`
		: 'https://localista.ngrok.app/auth/instagram/callback'
export const INSTAGRAM_AUTHORIZATION_ENDPOINT =
	'https://www.instagram.com/oauth/authorize'
export const INSTAGRAM_SHORT_LIVED_TOKEN_ENDPOINT =
	'https://api.instagram.com/oauth/access_token'
export const INSTAGRAM_LONG_LIVED_TOKEN_ENDPOINT =
	'https://graph.instagram.com/access_token'
export const INSTAGRAM_REFRESH_TOKEN_ENDPOINT =
	'https://graph.instagram.com/refresh_access_token'
export const INSTAGRAM_USER_INFO_ENDPOINT =
	'https://graph.instagram.com/v20.0/me'

export type InstagramWebhookField =
	| 'comments'
	| 'live_comments'
	| 'message_reactions'
	| 'messages'
	| 'messaging_optins'
	| 'messaging_postbacks'
	| 'messaging_referral'
	| 'messaging_seen'

export const WebhookResponseSchema = z.object({
	success: z.boolean(),
})

export const InstagramMessageSchema = z.object({
	id: z.string(),
	from: z.object({
		id: z.string(),
		username: z.string(),
	}),
	to: z.object({
		data: z.array(
			z.object({
				id: z.string(),
				username: z.string(),
			}),
		),
	}),
	message: z.string(),
	created_time: z.string().pipe(z.date()),
})

export const InstagramConversationsSchema = z.object({
	data: z.array(
		z.object({
			id: z.string(),
			updated_time: z.string().pipe(z.date()),
		}),
	),
	paging: z.object({
		cursors: z.object({
			after: z.string(),
		}),
		next: z.string().optional(),
	}),
})

export const InstagramMessagesSchema = z.object({
	id: z.string(),
	data: z.array(
		z.object({
			id: z.string(),
			created_time: z.string().pipe(z.date()),
			is_unsupported: z.boolean(),
		}),
	),
	paging: z.object({
		cursors: z.object({
			after: z.string(),
		}),
		next: z.string().optional(),
	}),
})

export const InstagramErrorSchema = z.object({
	error: z.object({
		message: z.string(),
		type: z.string(),
		code: z.number(),
		error_subcode: z.number().optional(),
		fbtrace_id: z.string().optional(),
	}),
})

export class InstagramApi implements Api {
	private id: string
	private accessToken: string
	private baseUrl = 'https://graph.instagram.com/v20.0'
	private api: KyInstance
	private session: Session | undefined
	private providerId: string

	constructor(
		connection: Pick<Connection, 'id' | 'accessToken' | 'providerId'>,
		session?: Session,
	) {
		this.accessToken = connection.accessToken
		this.id = connection.id
		this.providerId = connection.providerId
		this.session = session
		this.api = ky.create({
			hooks: {
				afterResponse: [
					async (request, options, response) => {
						try {
							const responseClone = response.clone()
							const body = await responseClone.json()
							const parsedBody = InstagramErrorSchema.safeParse(body)
							if (
								response.status === 400 &&
								parsedBody.success &&
								parsedBody.data.error.code === 190
							) {
								await this.refreshAccessToken()
								return ky(request, {...options, retry: 1})
							}

							return response
						} catch (error) {
							return ky(request, {...options, retry: 1})
						}
					},
				],
			},
			retry: {limit: 1},
		})
	}

	async getAppUserInfo() {
		const searchParams = new URLSearchParams({
			access_token: this.accessToken,
		})
		const url = `${this.baseUrl}/me`
		return this.api
			.get(url, {searchParams})
			.json<z.infer<typeof InstagramAppUserSchema>>()
	}

	async getUserInfo({
		id = 'me',
		fields = ['id'],
	}: {
		id: string
		fields: InstagramFields[]
	}) {
		const searchParams = new URLSearchParams({
			fields: fields.join(','),
			access_token: this.accessToken,
		})
		const url = `${this.baseUrl}/${id}`
		return this.api
			.get(url, {searchParams})
			.json<z.infer<typeof InstagramUserSchema>>()
	}

	async getMessageInfo(id: string) {
		const searchParams = new URLSearchParams({
			access_token: this.accessToken,
			fields: ['id', 'from', 'to', 'message', 'created_time'].join(','),
		})
		const url = `${this.baseUrl}/${id}`
		return this.api
			.get(url, {searchParams})
			.json<z.infer<typeof InstagramMessageSchema>>()
	}

	async conversations(nextUrl?: string) {
		const searchParams = new URLSearchParams({
			platform: INSTAGRAM_PROVIDER_NAME,
			access_token: this.accessToken,
		})
		const url = nextUrl || `${this.baseUrl}/me/conversations`
		return this.api
			.get(url, {searchParams})
			.json<z.infer<typeof InstagramConversationsSchema>>()
	}

	async messages(conversationId: string, nextUrl?: string) {
		const searchParams = new URLSearchParams({
			access_token: this.accessToken,
		})
		const url = nextUrl || `${this.baseUrl}/${conversationId}/messages`
		return this.api
			.get(url, {searchParams})
			.json<z.infer<typeof InstagramMessagesSchema>>()
	}

	async subscribeToWebhooks(fields: InstagramWebhookField[]) {
		const searchParams = new URLSearchParams({
			subscribed_fields: fields.join(','),
			access_token: this.accessToken,
		})
		const url = `${this.baseUrl}/${this.providerId}/subscribed_apps`
		return this.api
			.post(url, {searchParams})
			.json<z.infer<typeof WebhookResponseSchema>>()
	}

	async refreshAccessToken() {
		const searchParams = new URLSearchParams({
			grant_type: 'ig_refresh_token',
			access_token: this.accessToken,
		})
		const response = await ky
			.get(INSTAGRAM_REFRESH_TOKEN_ENDPOINT, {searchParams})
			.json<z.infer<typeof LongLivedAccessTokenSchema>>()

		this.accessToken = response.access_token
		const connection = await prisma.connection.update({
			where: {id: this.id},
			data: {
				accessToken: response.access_token,
				expiresAt: add(new Date(), {seconds: response.expires_in}),
				tokenType: response.token_type,
			},
		})
		this.session?.set(authenticator.sessionKey, {
			...response,
			providerName: INSTAGRAM_PROVIDER_NAME,
			providerId: connection.providerId,
			userId: connection.userId,
			accessToken: response.access_token,
			tokenType: response.token_type,
			expiresAt: add(new Date(), {seconds: response.expires_in}),
		})
		return response
	}
}
