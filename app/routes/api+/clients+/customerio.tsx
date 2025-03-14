import {parseWithZod} from '@conform-to/zod'
import {CustomerIoRegion} from '@prisma/client'
import {
	data,
	redirect,
	type ActionFunctionArgs,
	type LoaderFunctionArgs,
} from '@remix-run/node'
import {z} from 'zod'
import {setAppsignalError} from '~/utils/analytics/appsignal.server'
import {requireUser} from '~/utils/auth/auth.server'
import {createToastHeaders} from '~/utils/cookies/toast.server'
import {prisma} from '~/utils/data/db.server'

import {validatePostRequest} from '~/utils/forms/forms.server'

export const CustomerIoFormSchema = z.object({
	siteId: z.string(),
	apiKey: z.string(),
	region: z.nativeEnum(CustomerIoRegion),
})

export async function loader({request}: LoaderFunctionArgs) {
	await requireUser(request)
	return redirect('/settings')
}

export async function action({request}: ActionFunctionArgs) {
	const {client} = await requireUser(request)
	const formData = await validatePostRequest(request)
	const submission = parseWithZod(formData, {schema: CustomerIoFormSchema})

	if (submission.status !== 'success') {
		return data({status: 'error', result: submission.reply()} as const, {
			status: submission.status === 'error' ? 400 : 200,
		})
	}

	const {siteId, apiKey, region} = submission.value

	await prisma.client
		.update({
			where: {id: client.id},
			data: {
				customerIoSiteId: siteId,
				customerIoApiKey: apiKey,
				customerIoRegion: region,
				customerIoEnabled: Boolean(siteId && apiKey && region),
			},
		})
		.catch(async error => {
			setAppsignalError(error)
			return data(
				{
					status: 'error',
					result: submission.reply({
						formErrors: ['Failed to connect to Customer.io'],
					}),
				} as const,
				{
					status: 500,
				},
			)
		})

	return data({status: 'success'} as const, {
		headers: await createToastHeaders({
			status: 'success',
			title: 'Success',
			description: 'Connected successfully to Customer.io',
		}),
	})
}
