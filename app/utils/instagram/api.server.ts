import {type Connection} from '@prisma/client'
import {type Session} from '@remix-run/node'
import {add} from 'date-fns'
import ky, {type KyInstance} from 'ky'
import {z} from 'zod'
import {authenticator} from '../auth.server'
import {prisma} from '../db.server'
import {
	InstagramStrategyName,
	type InstagramFields,
	type InstagramUserSchema,
	type LongLivedAccessTokenSchema,
} from '../providers/instagram.server'
import {type Api} from '../providers/provider'

export const INSTAGRAM_REDIRECT_URI =
	'https://localista.ngrok.app/auth/instagram/callback'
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
		this.api = ky.extend({
			hooks: {
				afterResponse: [
					async (request, options, response) => {
						if (response.status === 400) {
							await this.refreshAccessToken()
							return this.api(request, options)
						}

						return response
					},
				],
			},
			retry: {limit: 1},
		})
	}

	async getUserInfo(fields: InstagramFields[] = ['user_id']) {
		const searchParams = new URLSearchParams({
			fields: fields.join(','),
			access_token: this.accessToken,
		})
		const url = `${this.baseUrl}/me`
		return await this.api
			.get(url, {searchParams})
			.json<z.infer<typeof InstagramUserSchema>>()
	}

	async subscribeToWebhooks(fields: InstagramWebhookField[]) {
		const searchParams = new URLSearchParams({
			subscribed_fields: fields.join(','),
			access_token: this.accessToken,
		})
		const url = `${this.baseUrl}/${this.providerId}/subscribed_apps`
		return await this.api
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
			providerName: InstagramStrategyName,
			providerId: connection.providerId,
			clientId: connection.clientId,
			accessToken: response.access_token,
			tokenType: response.token_type,
			expiresAt: add(new Date(), {seconds: response.expires_in}),
		})
		return response
	}
}
