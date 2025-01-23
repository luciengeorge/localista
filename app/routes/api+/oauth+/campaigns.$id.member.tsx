import {type LoaderFunctionArgs} from '@remix-run/node'
import invariant from 'tiny-invariant'
import {
	HUBSPOT_PROVIDER_NAME,
	SALESFORCE_PROVIDER_NAME,
} from '~/components/provider_connection_form'
import {requireUser} from '~/utils/auth.server'
import {prisma} from '~/utils/db.server'
import {unified} from '~/utils/unified.server'

export async function loader({request, params}: LoaderFunctionArgs) {
	try {
		invariant(params.id, 'Expected params.id')

		const {user} = await requireUser(request)
		const connection = await prisma.connection.findFirstOrThrow({
			select: {providerId: true, providerName: true},
			where: {
				userId: user.id,
				providerName: {
					in: [SALESFORCE_PROVIDER_NAME, HUBSPOT_PROVIDER_NAME],
				},
			},
		})

		const members = await unified.member.listMartechMembers({
			connectionId: connection.providerId,
			listId: params.id,
		})
		return members
	} catch (error) {
		return null
	}
}
