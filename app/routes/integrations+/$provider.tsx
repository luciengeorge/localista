import {type ActionFunctionArgs} from '@remix-run/node'
import invariant from 'tiny-invariant'
import {ProviderNameSchema} from '~/components/provider_connection_form'
import {requireUser} from '~/utils/auth.server'
import {requireClient} from '~/utils/client.server'
import {validateCSRF} from '~/utils/csrf.server'
import {prisma} from '~/utils/db.server'
import {checkHoneypot} from '~/utils/honeypot.server'
import {redirectWithToast} from '~/utils/toast.server'

export async function action({request, params}: ActionFunctionArgs) {
	await requireUser(request)
	const formData = await request.formData()
	await validateCSRF(formData, request.headers)
	checkHoneypot(formData)
	const client = await requireClient(request)
	invariant(client, 'Client not found')

	const providerName = ProviderNameSchema.parse(params.provider)
	await prisma.connection.deleteMany({
		where: {
			providerName,
			AND: {
				clientId: client.id,
			},
		},
	})
	await prisma.url.deleteMany({
		where: {
			clientId: client.id,
		},
	})

	return await redirectWithToast('/integrations', {
		status: 'success',
		title: 'Disconnected',
		description: `You have disconnected from ${providerName}.`,
	})
}
