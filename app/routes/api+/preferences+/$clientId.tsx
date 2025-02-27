import {invariantResponse} from '@epic-web/invariant'
import {type ActionFunctionArgs} from '@remix-run/node'
import {sendAppsignalError} from '~/utils/appsignal.server'
import {redirectWithToast} from '~/utils/cookies/toast.server.ts'
import {prisma} from '~/utils/db.server.ts'
import {validatePostRequest} from '~/utils/forms.server'

export async function action({params, request}: ActionFunctionArgs) {
	try {
		invariantResponse(params.clientId, 'client id should be defined')

		const formData = await validatePostRequest(request)
		const formDataAsObject = Object.fromEntries([...formData.entries()])
		const newPreferences = Object.keys(formDataAsObject).reduce(
			(acc, key) => {
				if (key === 'syncCrm') {
					acc[key] = formDataAsObject[key] === 'true'
				}

				return acc
			},
			{} as Record<string, any>,
		)
		const clientPreferences = await prisma.client.findFirstOrThrow({
			where: {id: params.clientId},
			select: {preferences: true},
		})

		await prisma.client.update({
			where: {
				id: params.clientId,
			},
			data: {
				preferences: {
					...(clientPreferences.preferences as object),
					...newPreferences,
				},
			},
		})
		return redirectWithToast('/settings', {
			status: 'success',
			description: 'Preferences updated',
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

		return redirectWithToast('/settings', {
			status: 'error',
			title: 'Error',
			description: message,
		})
	}
}
