import {sendAppsignalError} from '../analytics/appsignal.server'
import {
	FindEmailByLinkedinUrlResponseSchema,
	type FindPersonEmailInput,
	FindPersonEmailResponseSchema,
	ValidateEmailResponseSchema,
} from './schemas'

export class AnyMailFinderClient {
	async findPersonEmail(input: FindPersonEmailInput) {
		try {
			const response = await fetch(
				'https://api.anymailfinder.com/v5.0/search/person.json',
				{
					method: 'POST',
					body: JSON.stringify(input),
					headers: {
						'Content-Type': 'application/json',
						Authorization: `Bearer ${process.env.ANY_MAIL_FINDER_API_KEY}`,
					},
				},
			)

			if (!response.ok) {
				throw new Error(
					`AnyMailFinder API error: ${response.status} ${response.statusText}`,
				)
			}

			const data = await response.json()
			const parsed = FindPersonEmailResponseSchema.parse(data)
			return parsed
		} catch (error) {
			sendAppsignalError(error, {
				input,
				method: 'findPersonEmail',
			})
			return {
				success: false,
				input: input,
				error: 'unknown',
				error_explained: 'An unknown error occurred',
				cause: error,
			}
		}
	}

	async findEmailByLinkedinUrl(linkedin_url: string) {
		try {
			const response = await fetch(
				'https://api.anymailfinder.com/v5.0/search/linkedin-url.json',
				{
					method: 'POST',
					body: JSON.stringify({
						linkedin_url,
					}),
					headers: {
						'Content-Type': 'application/json',
						Authorization: `Bearer ${process.env.ANY_MAIL_FINDER_API_KEY}`,
					},
				},
			)

			if (!response.ok) {
				throw new Error(
					`AnyMailFinder API error: ${response.status} ${response.statusText}`,
				)
			}

			const data = await response.json()
			const parsed = FindEmailByLinkedinUrlResponseSchema.parse(data)
			return parsed
		} catch (error) {
			sendAppsignalError(error, {
				input: {linkedin_url},
				method: 'findEmailByLinkedinUrl',
			})
			return {
				success: false,
				input: {linkedin_url},
				error: 'unknown',
				error_explained: 'An unknown error occurred',
				cause: error,
			}
		}
	}

	async validateEmail(email: string) {
		try {
			const response = await fetch(
				'https://api.anymailfinder.com/v5.0/validate.json',
				{
					method: 'POST',
					body: JSON.stringify({email}),
					headers: {
						'Content-Type': 'application/json',
						Authorization: `Bearer ${process.env.ANY_MAIL_FINDER_API_KEY}`,
					},
				},
			)

			if (!response.ok) {
				throw new Error(
					`AnyMailFinder API error: ${response.status} ${response.statusText}`,
				)
			}

			const data = await response.json()
			const parsed = ValidateEmailResponseSchema.parse(data)
			return parsed
		} catch (error) {
			sendAppsignalError(error, {
				input: {email},
				method: 'validateEmail',
			})
			return null
		}
	}
}
