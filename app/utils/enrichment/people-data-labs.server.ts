import {sendAppsignalError} from '../analytics/appsignal.server'
import {
	type PeopleDataLabsEnrichCompanyInput,
	PeopleDataLabsEnrichCompanyResponseSchema,
	PeopleDataLabsResponseSchema,
} from './schemas'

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
			console.log({error})
			sendAppsignalError(error, {
				input: {linkedinUrl},
				method: 'enrichContact',
			})
			console.error('PeopleDataLabs enrichment error:', error)
			return null
		}
	}

	async enrichCompany(input: PeopleDataLabsEnrichCompanyInput) {
		try {
			const queryParams = new URLSearchParams()
			queryParams.append('pretty', 'false')
			queryParams.append('titlecase', 'false')
			queryParams.append('include_if_matched', 'false')
			queryParams.append('min_likelihood', '2')
			if ('companyName' in input && input.companyName) {
				queryParams.append('name', input.companyName)
			}
			if ('domain' in input && input.domain) {
				queryParams.append('website', input.domain)
			}
			const response = await fetch(
				`https://api.peopledatalabs.com/v5/company/enrich?${queryParams.toString()}`,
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
			return PeopleDataLabsEnrichCompanyResponseSchema.parse(data)
		} catch (error) {
			sendAppsignalError(error, {
				input: input,
				method: 'enrichCompany',
			})
			return null
		}
	}
}
