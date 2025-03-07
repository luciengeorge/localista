import {sendAppsignalError} from '../appsignal.server'
import {
	ContactOutLinkedinResponseSchema,
	ContactOutResponseSchema,
} from './schemas'

export class ContactOutClient {
	async enrichContact(input: {
		firstName?: string
		lastName?: string
		companyName?: string | null
		email?: string | null
	}) {
		try {
			const searchParams = new URLSearchParams()
			if (input.firstName) searchParams.append('first_name', input.firstName)
			if (input.lastName) searchParams.append('last_name', input.lastName)
			if (input.companyName)
				searchParams.append('company_name', input.companyName)
			if (input.email) searchParams.append('email', input.email)
			const response = await fetch(
				`https://api.contactout.com/v1/enrich?${searchParams.toString()}`,
			)

			if (!response.ok) {
				throw new Error(
					`ContactOut API error: ${response.status} ${response.statusText}`,
				)
			}

			const data = await response.json()
			return ContactOutResponseSchema.parse(data)
		} catch (error) {
			sendAppsignalError(error, {
				input,
				method: 'enrichContact',
			})
			return null
		}
	}

	async enrichContactWithLinkedin(linkedinUrl: string) {
		try {
			const searchParams = new URLSearchParams({
				profile: linkedinUrl,
			})
			const response = await fetch(
				`https://api.contactout.com/v1/linkedin/enrich?${searchParams.toString()}`,
				{
					method: 'GET',
					headers: {
						'Content-Type': 'application/json',
						Authorization: 'basic',
						token: process.env.CONTACTOUT_API_KEY,
					},
				},
			)

			if (!response.ok) {
				throw new Error(
					`ContactOut API error: ${response.status} ${response.statusText}`,
				)
			}

			const data = await response.json()
			return ContactOutLinkedinResponseSchema.parse(data)
		} catch (error) {
			sendAppsignalError(error, {
				input: {linkedinUrl},
				method: 'enrichContactWithLinkedin',
			})
			console.error('ContactOut enrichment error:', error)
			return null
		}
	}
}
