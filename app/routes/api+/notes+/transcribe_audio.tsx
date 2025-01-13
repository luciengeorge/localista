import {type ActionFunctionArgs} from '@remix-run/node'
import {setAppsignalError} from '~/utils/appsignal.server'
import {getData} from '~/utils/response.server'

export async function action({request, params}: ActionFunctionArgs) {
	try {
		// todo
	} catch (error) {
		if (error instanceof Response) throw error
		setAppsignalError(error)
		return await getData({
			status: 'error',
			toast: {
				title: 'Something went wrong',
				description: 'Something went wrong while handling your request',
			},
		})
	}
}
