import {imageValid} from '~/utils/media/media.ts'
import {AnyMailFinderClient} from './any-mail-finder.server'
import {ApolloClient} from './apollo.server'
import {ContactOutClient} from './contactout.server'
import {CoresignalClient} from './coresignal.server'
import {isEnoughData} from './helpers.server'
import {PeopleDataLabsClient} from './people-data-labs.server'
import {RocketSearchClient} from './rocket-search.server'

// Define a type for the input data
type EnrichmentInput = {
	firstName?: string
	lastName?: string
	companyName?: string
	email?: string
} | null

// Define a type for the enrichment result
type EnrichmentResult = {
	firstName: string
	lastName: string
	emails: string[]
	primaryEmail: string | null
	primaryPhoneNumber: string | null
	phoneNumbers: string[]
	linkedinUrls: string[]
	primaryLinkedinUrl: string | null
	companyName: string | null
	companyDomain: string | null
	companyWebsite: string | null
	role: string | null
	photoUrl: string | null
	enrichmentSources: string[]
	rawData: {
		initial: Record<string, any>
		company: Record<string, any>
		linkedin: Record<string, any>
		email: Record<string, any>
	}
}

// Helper to extract phone numbers from various sources and formats
function extractPhoneNumbers(data: any): string[] {
	const phoneNumbers: string[] = []

	if (!data) return phoneNumbers

	// Handle array of results
	if (Array.isArray(data)) {
		return data.flatMap(item => extractPhoneNumbers(item)).filter(Boolean)
	}

	// Handle RocketSearch phone format
	if (Array.isArray(data.phones)) {
		data.phones.forEach((phone: any) => {
			if (typeof phone === 'string') {
				phoneNumbers.push(phone)
			} else if (typeof phone === 'object' && phone.number) {
				phoneNumbers.push(phone.number)
			}
		})
	}

	// Handle RocketSearch response structure
	if (
		data.phones &&
		!Array.isArray(data.phones) &&
		typeof data.phones === 'object'
	) {
		Object.values(data.phones).forEach((phone: any) => {
			if (typeof phone === 'string') {
				phoneNumbers.push(phone)
			} else if (typeof phone === 'object' && phone.number) {
				phoneNumbers.push(phone.number)
			}
		})
	}

	// Handle ContactOut profile format
	if (data.profile && Array.isArray(data.profile)) {
		data.profile.forEach((profile: any) => {
			if (profile.phone && Array.isArray(profile.phone)) {
				phoneNumbers.push(...profile.phone.filter(Boolean))
			}
		})
	}

	// Handle ContactOut phone format
	if (data.contact_info?.phones && Array.isArray(data.contact_info.phones)) {
		phoneNumbers.push(...data.contact_info.phones.filter(Boolean))
	}

	// Handle ContactOut profiles section
	if (data.profiles) {
		// ContactOut profiles can be array or object with profile data
		if (Array.isArray(data.profiles)) {
			data.profiles.forEach((profile: any) => {
				if (profile.contact_info?.phones) {
					phoneNumbers.push(
						...[profile.contact_info.phones].flat().filter(Boolean),
					)
				}
			})
		} else if (typeof data.profiles === 'object') {
			Object.values(data.profiles).forEach((profile: any) => {
				if (profile?.contact_info?.phones) {
					phoneNumbers.push(
						...[profile.contact_info.phones].flat().filter(Boolean),
					)
				}
			})
		}
	}

	// Handle direct phone property
	if (data.phone && Array.isArray(data.phone)) {
		phoneNumbers.push(...data.phone.filter(Boolean))
	}

	// Handle phoneNumber property
	if (data.phoneNumber && Array.isArray(data.phoneNumber)) {
		phoneNumbers.push(...data.phoneNumber.filter(Boolean))
	}

	// Handle PDL phone formats
	if (data.mobile_phone) {
		phoneNumbers.push(data.mobile_phone)
	}

	if (Array.isArray(data.phone_numbers)) {
		phoneNumbers.push(...data.phone_numbers.filter(Boolean))
	}

	return [...new Set(phoneNumbers)].filter(Boolean)
}

// Helper to merge enrichment results preserving all values
function mergeResults(...results: (Record<string, any> | null)[]) {
	const merged: Record<string, any> = {}
	const emailValidityMap: Record<string, boolean> = {}

	// First pass: collect all values
	for (const result of results) {
		if (!result) continue

		// Extract phone numbers using the helper
		const extractedPhones = extractPhoneNumbers(result)
		if (extractedPhones.length > 0) {
			if (!merged.phone) {
				merged.phone = []
			}
			merged.phone.push(...extractedPhones)
		}

		for (const [key, value] of Object.entries(result)) {
			if (!value) continue

			// Initialize array if needed
			if (!merged[key]) {
				merged[key] = []
			}

			// Handle arrays
			if (Array.isArray(value)) {
				for (const item of value) {
					if (item && !merged[key].includes(item)) {
						merged[key].push(item)
					}
				}
			} else if (!merged[key].includes(value)) {
				merged[key].push(value)
			}

			// Track email validity if available
			if (key === 'emailValidity' && typeof value === 'boolean') {
				const email = result.email
				if (email) {
					emailValidityMap[email] = value
				}
			}
		}
	}

	// Deduplicate phone numbers
	if (merged.phone) {
		merged.phone = [...new Set(merged.phone)]
	}

	return {
		merged,
		emailValidityMap,
	}
}

// Add this function after extractDomainFromUrl
/**
 * Verify primary email using more robust email finding methods
 * @param primaryEmail Current primary email we've found through initial methods
 * @param firstName First name of the contact
 * @param lastName Last name of the contact
 * @param companyDomain Company domain for the contact
 * @param linkedinUrl LinkedIn URL if available
 * @param anyMailFinderClient Instance of AnyMailFinderClient
 * @returns Verified email or original email if verification fails
 */
async function verifyPrimaryEmail(
	primaryEmail: string,
	firstName: string | undefined,
	lastName: string | undefined,
	companyDomain: string | undefined,
	linkedinUrl: string | undefined,
	anyMailFinderClient: AnyMailFinderClient,
): Promise<string> {
	if (!primaryEmail) return ''

	let verifiedEmail = primaryEmail
	let foundValidEmail = false

	try {
		// Try LinkedIn-based verification if we have a LinkedIn URL
		if (linkedinUrl) {
			const linkedinResult =
				await anyMailFinderClient.findEmailByLinkedinUrl(linkedinUrl)

			// Check if we got a successful result with a valid email
			if (linkedinResult?.success && 'results' in linkedinResult) {
				// Safely access potential properties
				const emailAddress = linkedinResult.results.email
				const validation = linkedinResult.results.validation

				if (emailAddress && validation === 'valid') {
					// console.log('Found verified email via LinkedIn:', emailAddress)
					verifiedEmail = emailAddress
					foundValidEmail = true
				}
			}
		}

		// Try name/domain based verification if we have the necessary data and haven't found a valid email yet
		if (!foundValidEmail && firstName && lastName && companyDomain) {
			const input = {
				first_name: firstName,
				last_name: lastName,
				domain: companyDomain,
			}

			const nameResult = await anyMailFinderClient.findPersonEmail(input)

			// Check if we got a successful result with a valid email
			if (nameResult?.success && 'results' in nameResult) {
				// Safely access potential properties
				const emailAddress = nameResult.results.email
				const validation = nameResult.results.validation

				if (emailAddress && validation === 'valid') {
					// console.log('Found verified email via name search:', emailAddress)
					verifiedEmail = emailAddress
					foundValidEmail = true
				}
			}
		}
	} catch (error) {
		console.error('Error verifying primary email:', error)
	}

	return verifiedEmail
}

// Add this helper function before the enrich function
/**
 * Finds the first valid image URL from a list of URLs
 * @param photoUrls List of potential photo URLs
 * @param timeoutMs Timeout for the entire validation process in milliseconds (default: 2000ms)
 * @returns The first valid image URL or empty string if none are valid
 */
async function findValidPhotoUrl(
	photoUrls: (string | undefined)[],
	timeoutMs: number = 2000,
): Promise<string> {
	// Filter out undefined and empty values
	const filteredUrls = photoUrls.filter(
		url => url && url.trim().length > 0,
	) as string[]

	if (filteredUrls.length === 0) return ''

	// Create a promise that resolves after timeout
	const timeoutPromise = new Promise<string>(resolve => {
		setTimeout(() => resolve(''), timeoutMs)
	})

	// Create a promise that checks all URLs
	const validationPromise = (async () => {
		// Try each URL in sequence and return the first valid one
		for (const url of filteredUrls) {
			try {
				const isValid = await imageValid(url)
				if (isValid) {
					return url
				}
			} catch (error) {
				console.error('Error validating image URL:', url, error)
				// Continue to the next URL
			}
		}
		return ''
	})()

	// Race the validation against the timeout
	return Promise.race([validationPromise, timeoutPromise])
}

export async function enrich(
	data: EnrichmentInput,
): Promise<EnrichmentResult | null> {
	// Check if we have enough data to proceed
	if (!isEnoughData(data) || !data) {
		// console.log('Not enough data for enrichment:', data)
		return null
	}

	const {firstName, lastName, companyName, email} = data

	// Initialize clients
	const apolloClient = new ApolloClient()
	const anyMailFinderClient = new AnyMailFinderClient()
	const contactoutClient = new ContactOutClient()
	const peopleDataLabsClient = new PeopleDataLabsClient()
	const coresignalClient = new CoresignalClient()
	const rocketSearchClient = new RocketSearchClient()

	// Step 1: Initial enrichment with multiple clients
	// console.log('Starting initial enrichment...')
	const initialPromises = [
		apolloClient.enrichContact({firstName, lastName, companyName, email}),
		contactoutClient.enrichContact({firstName, lastName, companyName}),
		rocketSearchClient.enrichContact({firstName, lastName, companyName}),
	]

	const initialResults = await Promise.all(
		initialPromises.map(p =>
			p.catch(err => {
				console.error('Error in initial enrichment:', err)
				return null
			}),
		),
	)

	// Merge initial results
	const {merged: initialMerged} = mergeResults(...initialResults)

	// Extract useful information for further enrichment
	const emails = initialMerged.email || [email].filter(Boolean)
	const linkedinUrls = initialMerged.linkedinUrl || []

	// Extract company information from profiles if available
	const profileCompany =
		initialMerged.profiles?.[0]?.[Object.keys(initialMerged.profiles[0])[0]]
			?.company

	// Extract all company-related information from initial results
	const companyDomains = [
		...(initialMerged.companyDomain || []),
		...(initialMerged.company?.domain ? [initialMerged.company.domain] : []),
		...(initialMerged.companyWebsite
			? [extractDomainFromUrl(initialMerged.companyWebsite)]
			: []),
		...(profileCompany?.domain ? [profileCompany.domain] : []),
		...(profileCompany?.email_domain ? [profileCompany.email_domain] : []),
		...(profileCompany?.website
			? [extractDomainFromUrl(profileCompany.website)]
			: []),
	].filter(Boolean)

	const companyNames = [
		companyName,
		...(initialMerged.companyName || []),
		...(initialMerged.company?.name ? [initialMerged.company.name] : []),
		...(profileCompany?.name ? [profileCompany.name] : []),
	].filter(Boolean)

	// Extract company LinkedIn URLs from initial results
	const companyLinkedinUrls = [
		...(initialMerged.companyLinkedinUrl || []),
		...(initialMerged.company?.linkedinUrl
			? [initialMerged.company.linkedinUrl]
			: []),
		...(profileCompany?.url ? [profileCompany.url] : []),
	].filter(Boolean)

	// Step 2: Enrich company information using People Data Labs
	// console.log('Enriching company information...')
	const companyPromises = companyNames.map(name =>
		peopleDataLabsClient
			.enrichCompany({
				companyName: name,
				linkedInUrl:
					companyLinkedinUrls[0] ||
					linkedinUrls.find((url: string) =>
						url.toLowerCase().includes('/company/'),
					),
				domain: companyDomains[0],
			})
			.catch(err => {
				console.error('Error enriching company:', err)
				return null
			}),
	)

	const companyResults = await Promise.all(companyPromises)
	const {merged: companyMerged} = mergeResults(...companyResults)

	// Add company domains from company enrichment
	if (companyMerged.domain) {
		companyDomains.push(...companyMerged.domain)
	}
	if (companyMerged.website) {
		companyDomains.push(
			...companyMerged.website
				.map((url: string) => extractDomainFromUrl(url))
				.filter(Boolean),
		)
	}

	// Step 3: Enrich using LinkedIn URLs if available
	if (linkedinUrls.length > 0) {
		// console.log('Enriching with LinkedIn URLs...')

		// Check if each client has the required method before calling it
		const pdlPromises = linkedinUrls.map(
			(url: string) =>
				peopleDataLabsClient.enrichContact?.(url)?.catch?.(err => {
					console.error('Error enriching with PDL LinkedIn:', err)
					return null
				}) || Promise.resolve(null),
		)

		const contactOutPromises = linkedinUrls.map(
			(url: string) =>
				contactoutClient.enrichContactWithLinkedin?.(url)?.catch?.(err => {
					console.error('Error enriching with ContactOut LinkedIn:', err)
					return null
				}) || Promise.resolve(null),
		)

		// Add Coresignal client for LinkedIn URL enrichment
		const coresignalPromises = linkedinUrls.map((url: string) => {
			const shorthand = url.split('/').filter(Boolean).pop()
			return shorthand
				? coresignalClient.enrichContact(shorthand).catch((err: Error) => {
						console.error('Error enriching with Coresignal LinkedIn:', err)
						return null
					})
				: Promise.resolve(null)
		})

		const linkedinResults = await Promise.all([
			...pdlPromises,
			...contactOutPromises,
			...coresignalPromises,
		])

		const {merged: linkedinMerged} = mergeResults(...linkedinResults)

		// Extract emails from all LinkedIn sources
		if (linkedinMerged?.profile?.[0]?.email) {
			const emailsFromLinkedIn = Array.isArray(linkedinMerged.profile[0].email)
				? linkedinMerged.profile[0].email
				: [linkedinMerged.profile[0].email]

			emailsFromLinkedIn.forEach((email: string) => {
				if (email && !emails.includes(email)) {
					emails.push(email)
				}
			})
		}

		// Also extract work and personal emails if available
		if (linkedinMerged?.profile?.[0]?.work_email) {
			const workEmails = Array.isArray(linkedinMerged.profile[0].work_email)
				? linkedinMerged.profile[0].work_email
				: [linkedinMerged.profile[0].work_email]

			workEmails.forEach((email: string) => {
				if (email && !emails.includes(email)) {
					emails.push(email)
				}
			})
		}

		if (linkedinMerged?.profile?.[0]?.personal_email) {
			const personalEmails = Array.isArray(
				linkedinMerged.profile[0].personal_email,
			)
				? linkedinMerged.profile[0].personal_email
				: [linkedinMerged.profile[0].personal_email]

			personalEmails.forEach((email: string) => {
				if (email && !emails.includes(email)) {
					emails.push(email)
				}
			})
		}

		// Extract company details from ContactOut LinkedIn data if available
		if (linkedinMerged?.profile?.[0]?.company) {
			const company = linkedinMerged.profile[0].company

			// Add domain to the list of domains if available
			if (company.domain && !companyDomains.includes(company.domain)) {
				companyDomains.push(company.domain)
			}

			// Add website to the merged company data if available
			if (company.website) {
				if (!companyMerged.website) {
					companyMerged.website = []
				}
				if (!companyMerged.website.includes(company.website)) {
					companyMerged.website.push(company.website)
				}
			}
		}

		// Extract data from PDL results
		if (linkedinMerged?.data?.[0]) {
			const pdlData = linkedinMerged.data[0]

			// Extract company website
			if (pdlData.job_company_website) {
				if (!companyMerged.website) {
					companyMerged.website = []
				}
				companyMerged.website.push(pdlData.job_company_website)

				// Extract domain from website if we don't have a domain yet
				const domain = extractDomainFromUrl(pdlData.job_company_website)
				if (domain && !companyDomains.includes(domain)) {
					companyDomains.push(domain)
				}
			}

			// Extract company name
			if (
				pdlData.job_company_name &&
				!companyNames.includes(pdlData.job_company_name)
			) {
				companyNames.push(pdlData.job_company_name)
			}

			// Extract professional emails from PDL
			if (pdlData.emails && Array.isArray(pdlData.emails)) {
				pdlData.emails.forEach((emailObj: any) => {
					if (emailObj.address && !emails.includes(emailObj.address)) {
						emails.push(emailObj.address)
					}
				})
			}

			// Extract other emails from PDL
			if (pdlData.work_email && !emails.includes(pdlData.work_email)) {
				emails.push(pdlData.work_email)
			}

			if (pdlData.personal_emails && Array.isArray(pdlData.personal_emails)) {
				pdlData.personal_emails.forEach((email: string) => {
					if (email && !emails.includes(email)) {
						emails.push(email)
					}
				})
			}
		}

		// Extract domain and website from PDL response
		if (linkedinMerged?.data?.[0]?.job_company_website) {
			const website = linkedinMerged.data[0].job_company_website

			// Add website to company merged data
			if (!companyMerged.website) {
				companyMerged.website = []
			}
			if (!companyMerged.website.includes(website)) {
				companyMerged.website.push(website)
			}

			// Extract domain from website
			const domain = extractDomainFromUrl(website)
			if (domain && !companyDomains.includes(domain)) {
				companyDomains.push(domain)
			}
		}

		// Instead of reassigning arrays, use individual deduplication
		// Add any missing unique values from companyNames to the beginning
		const uniqueCompanyNames = [...new Set(companyNames)]
		companyNames.length = 0
		companyNames.push(...uniqueCompanyNames)

		// Add any missing unique values from companyDomains to the beginning
		const uniqueCompanyDomains = [...new Set(companyDomains)]
		companyDomains.length = 0
		companyDomains.push(...uniqueCompanyDomains)

		// Add any missing unique values from emails to the beginning
		const dedupedEmails = [...new Set(emails)]
		emails.length = 0
		emails.push(...dedupedEmails)

		// Step 4: Validate emails using AnyMailFinder
		// console.log('Validating emails...')
		// Combine all emails we've found
		const allEmails = [...emails, ...(linkedinMerged.email || [])]
		const uniqueEmails = [...new Set(allEmails)].filter(Boolean) as string[]

		const emailValidationPromises: Promise<any>[] = []

		// Validate existing emails
		uniqueEmails.forEach(emailAddr => {
			emailValidationPromises.push(
				anyMailFinderClient
					.validateEmail(String(emailAddr))
					.catch((err: Error) => {
						console.error('Error validating email:', err)
						return null
					}) || Promise.resolve(null),
			)
		})

		// Also try to find emails using name and domain if we have both
		if (firstName && lastName && companyDomains.length > 0) {
			companyDomains.forEach((domain: string) => {
				if (!domain) return

				const email = `${firstName.toLowerCase()}.${lastName.toLowerCase()}@${domain}`
				emailValidationPromises.push(
					anyMailFinderClient.validateEmail(email).catch((err: Error) => {
						console.error('Error validating email with domain:', err)
						return null
					}) || Promise.resolve(null),
				)
			})
		}

		// Try to find emails using LinkedIn URLs
		linkedinUrls.forEach((url: string) => {
			emailValidationPromises.push(
				anyMailFinderClient.findEmailByLinkedinUrl(url).catch((err: Error) => {
					console.error('Error finding email with LinkedIn:', err)
					return null
				}) || Promise.resolve(null),
			)
		})

		const emailResults = await Promise.all(emailValidationPromises)
		const {merged: emailMerged, emailValidityMap} = mergeResults(
			...emailResults,
		)

		// Final aggregation
		const finalResult: EnrichmentResult = {
			firstName: initialMerged.firstName?.[0] || firstName || '',
			lastName: initialMerged.lastName?.[0] || lastName || '',
			emails: uniqueEmails.filter(
				(email): email is string =>
					typeof email === 'string' && emailValidityMap[email] !== false,
			),
			primaryEmail:
				findBestEmail(
					uniqueEmails.filter((e): e is string => typeof e === 'string'),
					emailValidityMap,
				) || '',
			phoneNumbers: [
				...new Set([
					...(initialMerged.phoneNumber || []),
					...(initialMerged.phone || []),
					...extractPhoneNumbers(initialResults),
				]),
			].filter(Boolean),
			primaryPhoneNumber:
				initialMerged.phone?.[0] || linkedinMerged.phone?.[0] || null,
			linkedinUrls: [
				...new Set(linkedinUrls.map((url: any) => String(url))),
			] as string[],
			primaryLinkedinUrl: linkedinUrls[0] || '',
			companyName: companyNames[0] || '',
			companyDomain: companyDomains[0] || '',
			companyWebsite: companyMerged.website?.[0] || '',
			role:
				initialMerged.companyRole?.[0] || linkedinMerged.companyRole?.[0] || '',
			photoUrl: await findValidPhotoUrl([
				initialMerged.photoUrl?.[0],
				linkedinMerged.photoUrl?.[0],
				linkedinMerged.profile?.[0]?.profile_picture_url,
				linkedinMerged.data?.[0]?.profile_pic,
				linkedinMerged.data?.[0]?.profile_image,
				linkedinMerged.data?.[0]?.picture,
				linkedinMerged.data?.[0]?.image,
				linkedinMerged.data?.[0]?.avatar,
			]),
			enrichmentSources: getUsedSources(
				initialResults,
				companyResults,
				linkedinResults,
				emailResults,
			),
			rawData: {
				initial: initialMerged,
				company: companyMerged,
				linkedin: linkedinMerged,
				email: emailMerged,
			},
		}

		// Ensure we capture company data from LinkedIn
		// Extract domain from LinkedIn if available
		if (
			linkedinMerged?.profile?.[0]?.company?.domain &&
			!finalResult.companyDomain
		) {
			finalResult.companyDomain = linkedinMerged.profile[0].company.domain
		}

		// Extract website from LinkedIn if available
		if (
			linkedinMerged?.profile?.[0]?.company?.website &&
			!finalResult.companyWebsite
		) {
			finalResult.companyWebsite = linkedinMerged.profile[0].company.website
		}

		// Extract domain from PDL if available
		if (linkedinMerged?.data?.[0]?.job_company_website) {
			// Set website if not already set
			if (!finalResult.companyWebsite) {
				finalResult.companyWebsite = linkedinMerged.data[0].job_company_website
			}

			// Extract domain from website if not already set
			if (!finalResult.companyDomain) {
				const domain = extractDomainFromUrl(
					linkedinMerged.data[0].job_company_website,
				)
				if (domain) {
					finalResult.companyDomain = domain
				}
			}
		}

		// Verify the primary email using more robust search methods
		finalResult.primaryEmail = await verifyPrimaryEmail(
			finalResult.primaryEmail || '',
			finalResult.firstName,
			finalResult.lastName,
			finalResult.companyDomain || undefined,
			finalResult.primaryLinkedinUrl || undefined,
			anyMailFinderClient,
		)

		// console.log('Enrichment complete')

		return finalResult
	}

	// Ensure linkedinUrls is typed as string array and cast items to string
	const typedLinkedinUrls: string[] = (linkedinUrls || [])
		.filter(
			(url: any): url is string =>
				typeof url === 'string' || url instanceof String,
		)
		.map((url: any) => String(url))
		.filter((url: string) => url.length > 0)

	// Type-safe emails array
	const typedEmails: string[] = (emails || [])
		.filter((email: any): email is string => typeof email === 'string')
		.filter(Boolean)
		.map((email: string) => email)

	// Add a final verification for the primary email
	const verifiedEmail = await verifyPrimaryEmail(
		typedEmails[0] || '',
		firstName,
		lastName,
		companyDomains[0],
		typedLinkedinUrls[0],
		anyMailFinderClient,
	)

	return {
		firstName: firstName || '',
		lastName: lastName || '',
		emails: [...new Set(typedEmails)],
		primaryEmail: verifiedEmail || typedEmails[0] || '',
		phoneNumbers: [
			...new Set([
				...(initialMerged.phoneNumber || []),
				...(initialMerged.phone || []),
				...extractPhoneNumbers(initialResults),
			]),
		].filter(Boolean),
		primaryPhoneNumber:
			initialMerged.phone?.[0] || initialMerged.phoneNumber?.[0] || null,
		linkedinUrls: [...new Set(typedLinkedinUrls)],
		primaryLinkedinUrl: typedLinkedinUrls[0] || '',
		companyName: companyNames[0] || '',
		companyDomain: companyDomains[0] || '',
		companyWebsite: companyMerged.website?.[0] || '',
		role: initialMerged.companyRole?.[0] || '',
		photoUrl: await findValidPhotoUrl([initialMerged.photoUrl?.[0]]),
		enrichmentSources: getUsedSources(
			initialResults,
			companyResults,
			typedLinkedinUrls.map(() => null),
			typedEmails.map(() => null),
		),
		rawData: {
			initial: initialMerged,
			company: companyMerged,
			linkedin: {},
			email: {},
		},
	}
}

// Helper to extract domain from a URL
function extractDomainFromUrl(url: string): string | null {
	try {
		const parsedUrl = new URL(url.startsWith('http') ? url : `https://${url}`)
		return parsedUrl.hostname.replace(/^www\./, '')
	} catch (e) {
		return null
	}
}

// Find the best email from the list based on validity
function findBestEmail(
	emails: string[],
	validityMap: Record<string, boolean>,
): string | undefined {
	// First, prefer validated emails
	const validatedEmails = emails.filter(email => validityMap[email] === true)
	if (validatedEmails.length > 0) return validatedEmails[0]

	// Then, emails without validation info (not explicitly invalid)
	const unknownEmails = emails.filter(email => validityMap[email] === undefined)
	if (unknownEmails.length > 0) return unknownEmails[0]

	// Finally, return the first email or undefined
	return emails[0]
}

// Get a list of sources that contributed to the enrichment
function getUsedSources(
	initialResults: any[],
	companyResults: any[],
	linkedinResults: any[],
	emailResults: any[],
): string[] {
	const sources: string[] = []

	if (initialResults.some(Boolean))
		sources.push('apollo', 'contactout', 'rocketsearch')
	if (companyResults.some(Boolean)) sources.push('peopledatalabs-company')
	if (linkedinResults.some(Boolean)) sources.push('linkedin-enrichment')
	if (emailResults.some(Boolean)) sources.push('email-validation')

	return sources
}
