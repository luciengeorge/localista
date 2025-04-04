import {type z} from 'zod'
import {EmailSchema} from '../auth/auth-schemas'
import {AnyMailFinderClient} from './any-mail-finder.server'
import {ApolloClient} from './apollo.server'
import {ContactOutClient} from './contactout.server'
import {isEnoughData, isPersonalEmail} from './helpers.server'
import {PeopleDataLabsClient} from './people-data-labs.server'
import {RocketSearchClient} from './rocket-search.server'
import {
	type ApolloResponseSchema,
	type ContactOutResponseSchema,
	type PeopleDataLabsResponseSchema,
	type RocketSearchResponseSchema,
} from './schemas'

type EnrichmentInput = {
	firstName?: string
	lastName?: string
	companyName?: string
	email?: string
} | null

type Result = {
	emails: {
		email: string
		source: string
		verified: boolean
		isPersonal: boolean
	}[]
	firstName: string | null
	lastName: string | null
	phoneNumbers: string[]
	linkedinUrls: Set<string>
	photoUrls: string[]
	role: string | null
	company: {
		name: string | null
		domain: string | null
		emailDomain: string | null
		website: string | null
		linkedinUrl: string | null
		logo: string | null
		size: string | null
	}
	raw: {
		apollo: z.infer<typeof ApolloResponseSchema> | null
		contactout: z.infer<typeof ContactOutResponseSchema> | null
		rocketsearch: z.infer<typeof RocketSearchResponseSchema> | null
		peopledatalabs: z.infer<typeof PeopleDataLabsResponseSchema> | null
	}
}

async function mergeApolloData(
	merged: Result,
	apolloResult: z.infer<typeof ApolloResponseSchema> | null,
) {
	if (!apolloResult) return

	const organization = apolloResult.person.organization
	const anyMailFinderClient = new AnyMailFinderClient()
	if (
		apolloResult.person.email_status === 'verified' &&
		apolloResult.person.email &&
		EmailSchema.safeParse(apolloResult.person.email).success
	) {
		merged.emails.push({
			email: apolloResult.person.email,
			source: 'apollo',
			verified: true,
			isPersonal: isPersonalEmail(apolloResult.person.email),
		})
	}
	for (const email of apolloResult.person.personal_emails || []) {
		const result = EmailSchema.safeParse(email)
		if (!result.success) continue

		const anyMailFinderResult = await anyMailFinderClient.validateEmail(email)
		merged.emails.push({
			email,
			source: 'apollo',
			verified: anyMailFinderResult?.success
				? anyMailFinderResult.validation === 'valid'
				: false,
			isPersonal: isPersonalEmail(email),
		})
	}

	if (apolloResult.person.linkedin_url) {
		merged.linkedinUrls.add(apolloResult.person.linkedin_url)
	}

	if (apolloResult.person.photo_url) {
		merged.photoUrls.push(apolloResult.person.photo_url)
	}

	if (apolloResult.person.title) {
		merged.role = apolloResult.person.title
	}

	if (organization?.name) {
		merged.company.name = organization.name
	}
	if (organization?.primary_domain) {
		merged.company.domain = organization.primary_domain
	}
	if (organization?.website_url) {
		merged.company.website = organization.website_url
	}
	if (organization?.linkedin_url) {
		merged.company.linkedinUrl = organization.linkedin_url
	}

	if (organization?.logo_url) {
		merged.company.logo = organization.logo_url
	}
	if (
		(!merged.company.size || !merged.company.size.includes('-')) &&
		organization?.estimated_num_employees
	) {
		merged.company.size = organization?.estimated_num_employees?.toString()
	}
}

async function mergeContactOutData(
	merged: Result,
	contactoutResult: z.infer<typeof ContactOutResponseSchema> | null,
) {
	if (!contactoutResult) return

	const anyMailFinderClient = new AnyMailFinderClient()
	const contactOutProfiles = contactoutResult.profiles
	if (Array.isArray(contactOutProfiles)) return

	for (const [linkedinUrl, profile] of Object.entries(contactOutProfiles)) {
		merged.linkedinUrls.add(linkedinUrl)
		merged.phoneNumbers.push(...profile.contact_info.phones.filter(Boolean))
		if (profile.profile_picture_url) {
			merged.photoUrls.push(profile.profile_picture_url)
		}
		if (profile.title && !merged.role) {
			merged.role = profile.title
		}
		if (profile.company.name && !merged.company.name) {
			merged.company.name = profile.company.name
		}
		if (profile.company.domain) {
			merged.company.domain = profile.company.domain
		}
		if (profile.company.email_domain) {
			merged.company.emailDomain = profile.company.email_domain
		}
		if (profile.company.website) {
			merged.company.website = profile.company.website
		}
		if (profile.company.url && !merged.company.linkedinUrl) {
			merged.company.linkedinUrl = profile.company.url
		}
		if (profile.company.website && !merged.company.website) {
			merged.company.website = profile.company.website
		}
		if (
			profile.company.size &&
			(!merged.company.size || !merged.company.size.includes('-'))
		) {
			merged.company.size = profile.company.size?.toString()
		}
		if (profile.company.logo_url && !merged.company.logo) {
			merged.company.logo = profile.company.logo_url
		}
		const workEmailStatus = profile.contact_info.work_email_status
		merged.emails.push(
			...profile.contact_info.emails
				.filter(email => EmailSchema.safeParse(email).success)
				.map(email => ({
					email,
					source: 'contactout',
					verified: !Array.isArray(workEmailStatus)
						? workEmailStatus[email] === 'Verified'
						: false,
					isPersonal: isPersonalEmail(email),
				})),
			...(await Promise.all(
				profile.contact_info.personal_emails
					.filter(email => EmailSchema.safeParse(email).success)
					.map(async email => {
						const anyMailFinderResult =
							await anyMailFinderClient.validateEmail(email)
						return {
							email,
							source: 'contactout',
							verified: anyMailFinderResult?.success
								? anyMailFinderResult.validation === 'valid'
								: false,
							isPersonal: isPersonalEmail(email),
						}
					}),
			)),
		)
	}
}

function mergeRocketSearchResult(
	merged: Result,
	rocketSearchResult: z.infer<typeof RocketSearchResponseSchema> | null,
) {
	if (!rocketSearchResult) return

	merged.emails.push(
		...rocketSearchResult.emails
			.filter(
				email =>
					email.smtp_valid === 'valid' &&
					EmailSchema.safeParse(email.email).success,
			)
			.map(email => ({
				email: email.email,
				source: 'rocketsearch',
				verified: true,
				isPersonal: email.type === 'personal',
			})),
	)
	merged.phoneNumbers.push(
		...rocketSearchResult.phones.map(phone => phone.number),
	)
	merged.linkedinUrls.add(rocketSearchResult.linkedin_url)
	if (rocketSearchResult.profile_pic) {
		merged.photoUrls.push(rocketSearchResult.profile_pic)
	}
	if (rocketSearchResult.current_title && !merged.role) {
		merged.role = rocketSearchResult.current_title
	}
	if (rocketSearchResult.current_employer && !merged.company.name) {
		merged.company.name = rocketSearchResult.current_employer
	}
	if (rocketSearchResult.current_employer_website && !merged.company.website) {
		merged.company.website = rocketSearchResult.current_employer_website
	}
	if (
		rocketSearchResult.current_employer_linkedin_url &&
		!merged.company.linkedinUrl
	) {
		merged.company.linkedinUrl =
			rocketSearchResult.current_employer_linkedin_url
	}
	if (rocketSearchResult.current_employer_domain && !merged.company.domain) {
		merged.company.domain = rocketSearchResult.current_employer_domain
	}
}

async function mergePeopleDataLabsResult(
	merged: Result,
	peopleDataLabsResult: z.infer<typeof PeopleDataLabsResponseSchema> | null,
) {
	if (!peopleDataLabsResult) return

	const anyMailFinderClient = new AnyMailFinderClient()
	const {data} = peopleDataLabsResult
	if (data.job_title && !merged.role) {
		merged.role = data.job_title
	}
	if (data.job_company_name && !merged.company.name) {
		merged.company.name = data.job_company_name
	}

	if (data.job_company_website && !merged.company.website) {
		merged.company.website = data.job_company_website
	}

	if (data.job_company_linkedin_url && !merged.company.linkedinUrl) {
		merged.company.linkedinUrl = data.job_company_linkedin_url
	}

	if (
		data.job_company_size &&
		(!merged.company.size || !merged.company.size.includes('-'))
	) {
		merged.company.size = data.job_company_size
	}

	if (
		data.work_email &&
		!merged.emails.find(email => email.email === data.work_email)
	) {
		const result = EmailSchema.safeParse(data.work_email)
		if (result.success) {
			const anyMailFinderResult = await anyMailFinderClient.validateEmail(
				data.work_email,
			)
			merged.emails.push({
				email: data.work_email,
				source: 'peopledatalabs',
				verified: anyMailFinderResult?.success
					? anyMailFinderResult.validation === 'valid'
					: false,
				isPersonal: isPersonalEmail(data.work_email),
			})
		}
	}

	for (const email of data.emails) {
		const result = EmailSchema.safeParse(email.address)
		if (!result.success) continue

		const anyMailFinderResult = await anyMailFinderClient.validateEmail(
			email.address,
		)
		merged.emails.push({
			email: email.address,
			source: 'peopledatalabs',
			verified: anyMailFinderResult?.success
				? anyMailFinderResult.validation === 'valid'
				: false,
			isPersonal: isPersonalEmail(email.address),
		})
	}

	merged.phoneNumbers.push(...data.phone_numbers.filter(Boolean))
	if (data.linkedin_url) {
		merged.linkedinUrls.add(data.linkedin_url)
	}
}

async function mergeResults({
	apolloResult,
	contactoutResult,
	rocketSearchResult,
	peopleDataLabsResult,
	enrichmentInput,
}: {
	apolloResult: z.infer<typeof ApolloResponseSchema> | null
	contactoutResult: z.infer<typeof ContactOutResponseSchema> | null
	rocketSearchResult: z.infer<typeof RocketSearchResponseSchema> | null
	peopleDataLabsResult: z.infer<typeof PeopleDataLabsResponseSchema> | null
	enrichmentInput: EnrichmentInput
}) {
	const merged: Result = {
		emails: [],
		firstName: enrichmentInput?.firstName || '',
		lastName: enrichmentInput?.lastName || '',
		phoneNumbers: [],
		linkedinUrls: new Set<string>(),
		photoUrls: [],
		role: '',
		company: {
			name: '',
			domain: null,
			emailDomain: null,
			website: null,
			linkedinUrl: null,
			logo: null,
			size: null,
		},
		raw: {
			apollo: apolloResult,
			contactout: contactoutResult,
			rocketsearch: rocketSearchResult,
			peopledatalabs: peopleDataLabsResult,
		},
	}
	await mergeApolloData(merged, apolloResult)
	await mergeContactOutData(merged, contactoutResult)
	mergeRocketSearchResult(merged, rocketSearchResult)
	await mergePeopleDataLabsResult(merged, peopleDataLabsResult)

	merged.emails = merged.emails
		.filter(email => email.verified)
		.sort((a, b) => {
			if (a.isPersonal && !b.isPersonal) return 1
			if (!a.isPersonal && b.isPersonal) return -1
			return 0
		})

	return merged
}

export async function enrich(data: EnrichmentInput) {
	if (!isEnoughData(data) || !data) {
		console.log('Not enough data for enrichment:', data)
		return null
	}

	const {firstName, lastName, companyName, email} = data

	const apolloClient = new ApolloClient()
	const contactoutClient = new ContactOutClient()
	const peopleDataLabsClient = new PeopleDataLabsClient()
	const rocketSearchClient = new RocketSearchClient()

	const initialPromises = [
		apolloClient.enrichContact({firstName, lastName, companyName, email}),
		contactoutClient.enrichContact({firstName, lastName, companyName}),
		rocketSearchClient.enrichContact({firstName, lastName, companyName}),
		peopleDataLabsClient.enrichContact({firstName, lastName, companyName}),
	]

	const [
		apolloResult,
		contactoutResult,
		rocketSearchResult,
		peopleDataLabsResult,
	] = await Promise.all(
		initialPromises.map(p =>
			p.catch(err => {
				console.error('Error in initial enrichment:', err)
				return null
			}),
		),
	)

	// Merge initial results
	const mergedResults = await mergeResults({
		enrichmentInput: data,
		apolloResult: apolloResult as z.infer<typeof ApolloResponseSchema> | null,
		contactoutResult: contactoutResult as z.infer<
			typeof ContactOutResponseSchema
		> | null,
		rocketSearchResult: rocketSearchResult as z.infer<
			typeof RocketSearchResponseSchema
		> | null,
		peopleDataLabsResult: peopleDataLabsResult as z.infer<
			typeof PeopleDataLabsResponseSchema
		> | null,
	})

	mergedResults.emails = mergedResults.emails.filter(email => {
		const result = EmailSchema.safeParse(email.email)
		return result.success
	})

	if (!mergedResults.company.name && data.companyName) {
		const peopleDataLabsResult = await peopleDataLabsClient.enrichCompany({
			companyName: data.companyName,
		})
		if (peopleDataLabsResult) {
			mergedResults.company.name = peopleDataLabsResult.name
			if (peopleDataLabsResult.website) {
				mergedResults.company.domain = peopleDataLabsResult.website
			}
			if (peopleDataLabsResult.linkedin_url) {
				mergedResults.company.linkedinUrl = peopleDataLabsResult.linkedin_url
			}
			if (peopleDataLabsResult.size) {
				mergedResults.company.size = peopleDataLabsResult.size
			}
		}
	}
	if (!mergedResults.company.name && data.companyName) {
		mergedResults.company.name = data.companyName
	}

	return mergedResults
}
