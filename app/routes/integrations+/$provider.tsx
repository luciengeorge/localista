import {type ActionFunctionArgs} from '@remix-run/node'
import {ProviderNameSchema} from '~/components/provider_connection_form.tsx'
import {requireUser} from '~/utils/auth.server.ts'
import {prisma} from '~/utils/db.server.ts'
import {validatePostRequest} from '~/utils/forms.server'
import {redirectWithToast} from '~/utils/toast.server.ts'

export async function action({request, params}: ActionFunctionArgs) {
	const {client} = await requireUser(request)
	await validatePostRequest(request)

	const providerName = ProviderNameSchema.parse(params.provider)
	prisma.$transaction([
		prisma.connection.deleteMany({
			where: {
				providerName,
				AND: {
					clientId: client.id,
				},
			},
		}),
		prisma.url.deleteMany({
			where: {
				clientId: client.id,
			},
		}),
		prisma.customField.deleteMany({
			where: {
				clientId: client.id,
			},
		}),
		// prisma.account.deleteMany({
		// 	where: {
		// 		clientId: client.id,
		// 	},
		// }),
	])

	return await redirectWithToast('/settings', {
		status: 'success',
		title: 'Disconnected',
		description: `You have disconnected from ${providerName}`,
	})
}
