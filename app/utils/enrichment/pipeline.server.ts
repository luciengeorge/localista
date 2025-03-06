// import {AnyMailFinderClient} from './any-mail-finder.server'
// import {ApolloClient} from './apollo.server'
// import {ContactOutClient} from './contactout.server'
// import {CoresignalClient} from './coresignal.server'
// import {isEnoughData} from './helpers.server'
// import {PeopleDataLabsClient} from './people-data-labs.server'
// import {RocketSearchClient} from './rocket-search.server'

// // Define a type for the input data
// type EnrichmentInput = {
// 	firstName?: string
// 	lastName?: string
// 	companyName?: string
// 	email?: string
// } | null

// // Define a type for the enrichment result
// type EnrichmentResult = {
// 	firstName: string
// 	lastName: string
// 	emails: string[]
// 	primaryEmail: string
// 	phoneNumbers: string[]
// 	linkedinUrls: string[]
// 	primaryLinkedinUrl: string
// 	companyName: string
// 	companyDomain: string
// 	companyWebsite: string
// 	role: string
// 	photoUrl: string
// 	enrichmentSources: string[]
// 	rawData: {
// 		initial: Record<string, any>
// 		company: Record<string, any>
// 		linkedin: Record<string, any>
// 		email: Record<string, any>
// 	}
// }

// // Helper to merge enrichment results preserving all values
// function mergeResults(...results: (Record<string, any> | null)[]) {
// 	const merged: Record<string, any> = {}
// 	const emailValidityMap: Record<string, boolean> = {}

// 	// First pass: collect all values
// 	for (const result of results) {
// 		if (!result) continue

// 		for (const [key, value] of Object.entries(result)) {
// 			if (!value) continue

// 			// Initialize array if needed
// 			if (!merged[key]) {
// 				merged[key] = []
// 			}

// 			// Handle arrays
// 			if (Array.isArray(value)) {
// 				for (const item of value) {
// 					if (item && !merged[key].includes(item)) {
// 						merged[key].push(item)
// 					}
// 				}
// 			} else if (!merged[key].includes(value)) {
// 				merged[key].push(value)
// 			}

// 			// Track email validity if available
// 			if (key === 'emailValidity' && typeof value === 'boolean') {
// 				const email = result.email
// 				if (email) {
// 					emailValidityMap[email] = value
// 				}
// 			}
// 		}
// 	}

// 	return {
// 		merged,
// 		emailValidityMap,
// 	}
// }

// export async function enrich(
// 	data: EnrichmentInput,
// ): Promise<EnrichmentResult | null> {
// 	// Check if we have enough data to proceed
// 	if (!isEnoughData(data)) {
// 		console.log('Not enough data for enrichment:', data)
// 		return null
// 	}

// 	const {firstName, lastName, companyName, email} = data!

// 	// Initialize clients
// 	const apolloClient = new ApolloClient()
// 	const anyMailFinderClient = new AnyMailFinderClient()
// 	const contactoutClient = new ContactOutClient()
// 	const peopleDataLabsClient = new PeopleDataLabsClient()
// 	const coresignalClient = new CoresignalClient()
// 	const rocketSearchClient = new RocketSearchClient()

// 	// Step 1: Initial enrichment with multiple clients
// 	console.log('Starting initial enrichment...')
// 	const initialPromises = [
// 		apolloClient.enrichContact({firstName, lastName, companyName, email}),
// 		contactoutClient.enrichContact({firstName, lastName, companyName, email}),
// 		rocketSearchClient.enrichContact({firstName, lastName, companyName}),
// 	]

// 	const initialResults = await Promise.all(
// 		initialPromises.map(p =>
// 			p.catch(err => {
// 				console.error('Error in initial enrichment:', err)
// 				return null
// 			}),
// 		),
// 	)

// 	// Merge initial results
// 	const {merged: initialMerged} = mergeResults(...initialResults)

// 	// Extract useful information for further enrichment
// 	const emails = initialMerged.email || [email].filter(Boolean)
// 	const linkedinUrls = initialMerged.linkedinUrl || []
// 	const companyDomains = initialMerged.companyDomain || []
// 	const companyNames = [
// 		companyName,
// 		...(initialMerged.companyName || []),
// 	].filter(Boolean)

// 	// Step 2: Enrich company information using People Data Labs
// 	console.log('Enriching company information...')
// 	const companyPromises = companyNames.map(name =>
// 		peopleDataLabsClient.enrichCompany({companyName: name}).catch(err => {
// 			console.error('Error enriching company:', err)
// 			return null
// 		}),
// 	)

// 	const companyResults = await Promise.all(companyPromises)
// 	const {merged: companyMerged} = mergeResults(...companyResults)

// 	// Add company domains from company enrichment
// 	if (companyMerged.domain) {
// 		companyDomains.push(...companyMerged.domain)
// 	}
// 	if (companyMerged.website) {
// 		companyDomains.push(
// 			...companyMerged.website
// 				.map((url: string) => extractDomainFromUrl(url))
// 				.filter(Boolean),
// 		)
// 	}

// 	// Step 3: Enrich with LinkedIn URLs if available
// 	console.log('Enriching with LinkedIn data...')

// 	// Only use clients that support LinkedIn enrichment
// 	const linkedinResults: any[] = []

// 	if (linkedinUrls.length > 0) {
// 		// Check if each client has the required method before calling it
// 		const pdlPromises = linkedinUrls.map(
// 			url =>
// 				peopleDataLabsClient.enrichContact?.(url)?.catch?.(err => {
// 					console.error('Error enriching with PDL LinkedIn:', err)
// 					return null
// 				}) || Promise.resolve(null),
// 		)

// 		const contactOutPromises = linkedinUrls.map(
// 			url =>
// 				contactoutClient.enrichContactWithLinkedin?.(url)?.catch?.(err => {
// 					console.error('Error enriching with ContactOut LinkedIn:', err)
// 					return null
// 				}) || Promise.resolve(null),
// 		)

// 		const [pdlResults, contactOutResults] = await Promise.all([
// 			Promise.all(pdlPromises),
// 			Promise.all(contactOutPromises),
// 		])

// 		linkedinResults.push(...pdlResults, ...contactOutResults)
// 	}

// 	const {merged: linkedinMerged} = mergeResults(...linkedinResults)

// 	// Step 4: Validate emails using AnyMailFinder
// 	console.log('Validating emails...')
// 	const allEmails = [...emails, ...(linkedinMerged.email || [])]
// 	const uniqueEmails = [...new Set(allEmails)].filter(Boolean) as string[]

// 	const emailValidationPromises: Promise<any>[] = []

// 	// Validate existing emails
// 	uniqueEmails.forEach(emailAddr => {
// 		emailValidationPromises.push(
// 			anyMailFinderClient.validateEmail?.(emailAddr)?.catch?.(err => {
// 				console.error('Error validating email:', err)
// 				return null
// 			}) || Promise.resolve(null),
// 		)
// 	})

// 	// Also try to find emails using name and domain if we have both
// 	if (firstName && lastName && companyDomains.length > 0) {
// 		companyDomains.forEach(domain => {
// 			if (!domain) return

// 			emailValidationPromises.push(
// 				anyMailFinderClient
// 					.findEmail?.({
// 						firstName,
// 						lastName,
// 						domain,
// 					})
// 					?.catch?.(err => {
// 						console.error('Error finding email with domain:', err)
// 						return null
// 					}) || Promise.resolve(null),
// 			)
// 		})
// 	}

// 	// Try to find emails using LinkedIn URLs
// 	linkedinUrls.forEach(url => {
// 		emailValidationPromises.push(
// 			anyMailFinderClient.findEmailByLinkedinUrl?.(url)?.catch?.(err => {
// 				console.error('Error finding email with LinkedIn:', err)
// 				return null
// 			}) || Promise.resolve(null),
// 		)
// 	})

// 	const emailResults = await Promise.all(emailValidationPromises)
// 	const {merged: emailMerged, emailValidityMap} = mergeResults(...emailResults)

// 	// Final aggregation
// 	const finalResult: EnrichmentResult = {
// 		firstName: initialMerged.firstName?.[0] || firstName || '',
// 		lastName: initialMerged.lastName?.[0] || lastName || '',
// 		emails: uniqueEmails.filter(email => emailValidityMap[email] !== false),
// 		primaryEmail: findBestEmail(uniqueEmails, emailValidityMap) || '',
// 		phoneNumbers: [
// 			...new Set([
// 				...(initialMerged.phone || []),
// 				...(linkedinMerged.phone || []),
// 			]),
// 		],
// 		linkedinUrls: [...new Set(linkedinUrls)],
// 		primaryLinkedinUrl: linkedinUrls[0] || '',
// 		companyName: companyNames[0] || '',
// 		companyDomain: companyDomains[0] || '',
// 		companyWebsite: companyMerged.website?.[0] || '',
// 		role:
// 			initialMerged.companyRole?.[0] || linkedinMerged.companyRole?.[0] || '',
// 		photoUrl: initialMerged.photoUrl?.[0] || linkedinMerged.photoUrl?.[0] || '',
// 		enrichmentSources: getUsedSources(
// 			initialResults,
// 			companyResults,
// 			linkedinResults,
// 			emailResults,
// 		),
// 		// Include raw data for debugging or advanced use
// 		rawData: {
// 			initial: initialMerged,
// 			company: companyMerged,
// 			linkedin: linkedinMerged,
// 			email: emailMerged,
// 		},
// 	}

// 	console.log('Enrichment complete')
// 	return finalResult
// }

// // Helper to extract domain from a URL
// function extractDomainFromUrl(url: string): string | null {
// 	try {
// 		const parsedUrl = new URL(url.startsWith('http') ? url : `https://${url}`)
// 		return parsedUrl.hostname.replace(/^www\./, '')
// 	} catch (e) {
// 		return null
// 	}
// }

// // Find the best email from the list based on validity
// function findBestEmail(
// 	emails: string[],
// 	validityMap: Record<string, boolean>,
// ): string | undefined {
// 	// First, prefer validated emails
// 	const validatedEmails = emails.filter(email => validityMap[email] === true)
// 	if (validatedEmails.length > 0) return validatedEmails[0]

// 	// Then, emails without validation info (not explicitly invalid)
// 	const unknownEmails = emails.filter(email => validityMap[email] === undefined)
// 	if (unknownEmails.length > 0) return unknownEmails[0]

// 	// Finally, return the first email or undefined
// 	return emails[0]
// }

// // Get a list of sources that contributed to the enrichment
// function getUsedSources(
// 	initialResults: any[],
// 	companyResults: any[],
// 	linkedinResults: any[],
// 	emailResults: any[],
// ): string[] {
// 	const sources: string[] = []

// 	if (initialResults.some(Boolean))
// 		sources.push('apollo', 'contactout', 'rocketsearch')
// 	if (companyResults.some(Boolean)) sources.push('peopledatalabs-company')
// 	if (linkedinResults.some(Boolean)) sources.push('linkedin-enrichment')
// 	if (emailResults.some(Boolean)) sources.push('email-validation')

// 	return sources
// }
