import {sendAppsignalError} from '../appsignal.server'
import {PeopleDataLabsResponseSchema} from './schemas'

export class PeopleDataLabsClient {
	async enrichContact(linkedinUrl: string) {
		try {
			// Build the request parameters
			const queryParams = new URLSearchParams()
			queryParams.append('profile', linkedinUrl)
			queryParams.append(
				'data_include',
				'emails,profiles,first_name,last_name,work_email,personal_emails,mobile_phone,twitter_url,facebook_url,job_title,linkedin_url,job_company_name,job_company_website,phone_numbers',
			)
			queryParams.append('pretty', 'false')
			queryParams.append('min_likelihood', '2')
			queryParams.append('include_if_matched', 'false')
			queryParams.append('titlecase', 'false')

			const response = await fetch(
				`https://api.peopledatalabs.com/v5/person/enrich?${queryParams.toString()}`,
				{
					method: 'GET',
					headers: {
						'x-api-key': process.env.PEOPLE_DATA_LABS_API_KEY,
						'Content-Type': 'application/json',
					},
				},
			)

			if (!response.ok) {
				throw new Error(
					`PeopleDataLabs API error: ${response.status} ${response.statusText}`,
				)
			}

			const data = await response.json()
			return PeopleDataLabsResponseSchema.parse(data)
		} catch (error) {
			sendAppsignalError(error)
			console.error('PeopleDataLabs enrichment error:', error)
			return null
		}
	}
}
