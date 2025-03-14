import {sendAppsignalError} from '../analytics/appsignal.server'
import {RocketSearchResponseSchema} from './schemas'

export class RocketSearchClient {
	async enrichContact(input: {
		firstName?: string
		lastName?: string
		companyName?: string | null
	}) {
		try {
			const searchParams = new URLSearchParams()
			const fullName = `${input.firstName} ${input.lastName}`.trim()
			searchParams.append('name', fullName)
			if (input.companyName)
				searchParams.append('current_employer', input.companyName)
			const response = await fetch(
				'http://api.rocketreach.co/api/v2/person/lookup',
				{
					headers: {
						'Api-Key': process.env.ROCKET_SEARCH_API_KEY,
					},
				},
			)

			if (!response.ok) {
				throw new Error(
					`RocketSearch API error: ${response.status} ${response.statusText}`,
				)
			}

			const data = await response.json()
			return RocketSearchResponseSchema.parse(data)
		} catch (error) {
			sendAppsignalError(error, {
				input,
				method: 'enrichContact',
			})
			return null
		}
	}
}
