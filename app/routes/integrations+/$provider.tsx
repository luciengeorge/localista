import {type ActionFunctionArgs} from '@remix-run/node'
import {ProviderNameSchema} from '~/components/provider_connection_form.tsx'
import {requireUser} from '~/utils/auth.server.ts'
import {requireClient} from '~/utils/client.server.ts'
import {validateCSRF} from '~/utils/csrf.server.ts'
import {prisma} from '~/utils/db.server.ts'
import {checkHoneypot} from '~/utils/honeypot.server.ts'
import {redirectWithToast} from '~/utils/toast.server.ts'

export async function action({request, params}: ActionFunctionArgs) {
	await requireUser(request)
	const formData = await request.formData()
	await validateCSRF(formData, request.headers)
	checkHoneypot(formData)
	const client = await requireClient(request)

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
		prisma.account.deleteMany({
			where: {
				clientId: client.id,
			},
		}),
	])

	return await redirectWithToast('/settings', {
		status: 'success',
		title: 'Disconnected',
		description: `You have disconnected from ${providerName}`,
	})
}
