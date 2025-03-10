import {invariantResponse} from '@epic-web/invariant'
import {PrismaClientKnownRequestError} from '@prisma/client/runtime/library'
import {
	type ActionFunctionArgs,
	data,
	type LoaderFunctionArgs,
} from '@remix-run/node'
import {sendAppsignalError} from '~/utils/appsignal.server'
import {requireUser} from '~/utils/auth.server'
import {redirectWithToast} from '~/utils/cookies/toast.server.ts'
import {prisma} from '~/utils/db.server.ts'
import {validatePostRequest} from '~/utils/forms.server'

export async function loader({request}: LoaderFunctionArgs) {
	try {
		const {client} = await requireUser(request)
		const url = new URL(request.url)

		invariantResponse(
			url.searchParams.has('provider'),
			'Must include provider query params',
		)

		const result = await prisma.$transaction([
			prisma.crmFieldsMapped.count({
				where: {
					clientId: client.id,
					provider: url.searchParams.get('provider') as
						| 'SALESFORCE'
						| 'HUBSPOT',
				},
			}),
			prisma.crmFieldsMapped.findMany({
				where: {
					clientId: client.id,
					provider: url.searchParams.get('provider') as
						| 'SALESFORCE'
						| 'HUBSPOT',
				},
			}),
		])
		return {status: 'success', fields: result[1], total: result[0]} as const
	} catch (error: Error | PrismaClientKnownRequestError | unknown) {
		return data(
			{
				status: 'error',
				message:
					error instanceof Error ||
					error instanceof PrismaClientKnownRequestError
						? error.message
						: 'Internal Error',
			} as const,
			{status: 500},
		)
	}
}

export async function action({request}: ActionFunctionArgs) {
	try {
		const formData = await validatePostRequest(request)
		const formDataAsObject = Object.fromEntries([...formData.entries()])
		const dataParsed = Object.keys(formDataAsObject).reduce(
			(acc, item) => {
				const [indexPart, keyPart] = item.split('.')

				if (keyPart && keyPart === 'delete') {
					acc.deleted.push(formDataAsObject[item])
					return acc
				}

				if (indexPart?.match(/\d+/) === null) return acc

				const index = parseInt(indexPart.match(/\d+/)[0])

				if (!acc.items[index]) {
					acc.items[index] = {[keyPart]: formDataAsObject[item]}
					return acc
				}

				acc.items[index][keyPart] = formDataAsObject[item]
				return acc
			},
			{deleted: [], items: []},
		)

		if (dataParsed.deleted.length) {
			await prisma.crmFieldsMapped.deleteMany({
				where: {
					id: {
						in: dataParsed.deleted,
					},
				},
			})
		}

		if (dataParsed.items.length) {
			await prisma.$transaction(tx => {
				return Promise.all(
					dataParsed.items.map(item => {
						if (item.id.length && !item.isDirty) return Promise.resolve(true)

						delete item.isDirty

						if (!item.id.length) {
							delete item.id
						}

						return tx.crmFieldsMapped.upsert({
							where: {id: item.id || ''},
							update: {
								...item,
								provider: item.provider,
							},
							create: {
								...item,
								provider: item.provider,
							},
						})
					}),
				)
			})
		}
		return redirectWithToast('/settings/integrations', {
			status: 'success',
			title: 'Success',
			description: 'Mapping done !',
		})
	} catch (error: Error | Response | unknown) {
		let message = 'Oups.. Something wrong happened try again or contact us'

		if (error instanceof Response) {
			if (error.status >= 500) sendAppsignalError(error)

			message = process.env.NODE_ENV === 'development' ? '' : message
		}

		if (error instanceof Error) {
			sendAppsignalError(error)
			message = process.env.NODE_ENV === 'development' ? error.message : message
		}

		return redirectWithToast('/settings/integrations', {
			status: 'error',
			title: 'Error',
			description: message,
		})
	}
}
