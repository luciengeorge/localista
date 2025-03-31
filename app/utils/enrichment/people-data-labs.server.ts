import {sendAppsignalError} from '../analytics/appsignal.server'
import {
	PeopleDataLabsEnrichCompanyResponseSchema,
	PeopleDataLabsResponseSchema,
	type PeopleDataLabsEnrichCompanyInput,
} from './schemas'

export class PeopleDataLabsClient {
	async enrichContact({
		firstName,
		lastName,
		companyName,
		linkedinUrl,
	}: {
		firstName?: string | null
		lastName?: string | null
		companyName?: string | null
		linkedinUrl?: string | null
	}) {
		const queryParams = new URLSearchParams()
		if (firstName) {
			queryParams.append('first_name', firstName)
		}
		if (lastName) {
			queryParams.append('last_name', lastName)
		}
		if (firstName && lastName) {
			queryParams.append('name', `${firstName} ${lastName}`)
		}
		if (companyName) {
			queryParams.append('company', companyName)
		}
		if (linkedinUrl) {
			queryParams.append('profile', linkedinUrl)
		}

		return await this._enrich(queryParams)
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

	async _enrich(queryParams: URLSearchParams) {
		try {
			queryParams.append(
				'data_include',
				'emails,profiles,first_name,last_name,work_email,personal_emails,mobile_phone,twitter_url,facebook_url,job_title,linkedin_url,job_company_name,job_company_website,job_company_size,job_company_linkedin_url,phone_numbers',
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
			sendAppsignalError(error, {
				input: {queryParams},
				method: 'enrichContact',
			})
			console.error('PeopleDataLabs enrichment error:', error, queryParams)
			return null
		}
	}
}
