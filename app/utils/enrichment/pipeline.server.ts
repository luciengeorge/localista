import {AnyMailFinderClient} from './any-mail-finder.server'
import {ApolloClient} from './apollo.server'
import {ContactOutClient} from './contactout.server'
import {CoresignalClient} from './coresignal.server'
import {PeopleDataLabsClient} from './people-data-labs.server'

export async function enrich(
	data: {
		firstName?: string
		lastName?: string
		companyName?: string
		email?: string
	} | null,
) {
	if (!data) return null

	const {firstName, lastName, companyName, email} = data
	const apolloClient = new ApolloClient()
	const anyMailFinderClient = new AnyMailFinderClient()
	const contactoutClient = new ContactOutClient()
	const peopleDataLabsClient = new PeopleDataLabsClient()
	const coreSignalClient = new CoresignalClient()
}
