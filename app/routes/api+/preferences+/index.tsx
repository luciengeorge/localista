import {type ActionFunctionArgs} from '@remix-run/node'
import {sendAppsignalError} from '~/utils/analytics/appsignal.server'
import {requireUser} from '~/utils/auth/auth.server'
import {redirectWithToast} from '~/utils/cookies/toast.server.ts'
import {prisma} from '~/utils/data/db.server'
import {validatePostRequest} from '~/utils/forms/forms.server'

export async function action({request}: ActionFunctionArgs) {
	try {
		const {client} = await requireUser(request)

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
			where: {id: client.id},
			select: {preferences: true},
		})

		await prisma.client.update({
			where: {
				id: client.id,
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
		let message = 'Oups.. Something went wrong. Try again or contact us'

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
