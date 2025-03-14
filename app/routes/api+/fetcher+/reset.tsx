import {type ActionFunctionArgs} from '@remix-run/node'
import {requireUser} from '~/utils/auth/auth.server'

export async function action({request}: ActionFunctionArgs) {
	await requireUser(request)
	return {}
}
