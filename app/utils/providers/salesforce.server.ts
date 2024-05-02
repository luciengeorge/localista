import {OAuth2Strategy} from 'remix-auth-oauth2'
import {z} from 'zod'
import {type AuthProvider} from './provider.ts'

const GitHubUserSchema = z.object({login: z.string()})

export class SalesforceProvider implements AuthProvider {
	getAuthStrategy() {
		return new OAuth2Strategy(
			{
				authorizationURL:
					'https://login.salesforce.com/services/oauth2/authorize',
				tokenURL: 'https://login.salesforce.com/services/oauth2/token',
				clientID: process.env.SALESFORCE_CLIENT_ID,
				clientSecret: process.env.SALESFORCE_CLIENT_SECRET,
				callbackURL: '/auth/salesforce/callback',
			},
			async ({
				accessToken,
				refreshToken,
				extraParams,
				profile,
				context,
				request,
			}) => {
				console.log({
					accessToken,
					refreshToken,
					extraParams,
					profile,
					context,
					request,
				})
				return {
					accessToken,
					refreshToken,
					idToken: extraParams.id_token,
					id: extraParams.id,
					tokenType: extraParams.token_type,
					instanceUrl: extraParams.instance_url,
				}
			},
		)
	}

	async resolveConnectionData(providerId: string) {
		const response = await fetch(`https://api.github.com/user/${providerId}`, {
			headers: {Authorization: `token ${process.env.GITHUB_TOKEN}`},
		})
		const rawJson = await response.json()
		const result = GitHubUserSchema.safeParse(rawJson)
		return {
			displayName: result.success ? result.data.login : 'Unknown',
			link: result.success ? `https://github.com/${result.data.login}` : null,
		} as const
	}
}
