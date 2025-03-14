import {OAuth2Strategy} from 'remix-auth-oauth2'
import {z} from 'zod'
import {INSTAGRAM_PROVIDER_NAME} from '~/components/provider_connection_form'
import {
	type InstagramExtraParams,
	type InstagramProfile,
} from '../auth/strategies/instagram.server'
import {
	INSTAGRAM_AUTHORIZATION_ENDPOINT,
	INSTAGRAM_REDIRECT_URI,
	INSTAGRAM_SHORT_LIVED_TOKEN_ENDPOINT,
} from '../instagram/api.server'
import {type AuthProvider, type ProviderUser} from './provider'

export const ShortLivedResponseSchema = z
	.object({
		access_token: z.string(),
	})
	.passthrough()

export const LongLivedAccessTokenSchema = z.object({
	access_token: z.string(),
	token_type: z.string(),
	expires_in: z.number(),
})

export const UserProfileSchema = z.object({
	user_id: z.string(),
})

export const InstagramUserSchema = z.object({
	id: z.string().optional(),
	username: z.string().optional(),
	name: z.string().optional(),
	profile_pic: z.string().optional(),
	follower_count: z.number().optional(),
	is_business_follow_user: z.boolean().optional(),
	is_user_follow_business: z.boolean().optional(),
	is_verified_user: z.boolean().optional(),
})

export const InstagramAppUserSchema = z.object({
	id: z.string(),
	user_id: z.string(),
	username: z.string(),
	name: z.string(),
	account_type: z.enum(['Business', 'Media_Creator']),
	profile_picture_url: z.string(),
	followers_count: z.string(),
	follows_count: z.string(),
	media_count: z.string(),
})

export class InstagramProvider implements AuthProvider {
	getAuthStrategy() {
		return new OAuth2Strategy<
			ProviderUser,
			InstagramProfile,
			InstagramExtraParams
		>(
			{
				clientId: process.env.INSTAGRAM_APP_ID,
				clientSecret: process.env.INSTAGRAM_APP_SECRET,
				authorizationEndpoint: INSTAGRAM_AUTHORIZATION_ENDPOINT,
				tokenEndpoint: INSTAGRAM_SHORT_LIVED_TOKEN_ENDPOINT,
				redirectURI: INSTAGRAM_REDIRECT_URI,
				scopes: ['business_basic,business_manage_messages'],
			},
			async params => {
				return {
					id: params.profile.id || '',
					provider: INSTAGRAM_PROVIDER_NAME,
					accessToken: params.tokens.access_token,
					tokenType: params.tokens.token_type,
					refreshToken: params.tokens.refresh_token,
					expiresIn: params.tokens.expires_in,
				}
			},
		)
	}
}
