import {requireUser} from '~/utils/auth/auth.server'
import type {Route} from './+types/reset'

export async function action({request}: Route.ActionArgs) {
	await requireUser(request)
	return {}
}
