import {sendAppsignalError} from '../appsignal.server'
import {ContactOutLinkedinResponseSchema} from './schemas'

export class ContactOutClient {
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
			console.log(data)
			return ContactOutLinkedinResponseSchema.parse(data)
		} catch (error) {
			sendAppsignalError(error)
			console.error('ContactOut enrichment error:', error)
			return null
		}
	}
}
