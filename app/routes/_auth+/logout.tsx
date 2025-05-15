import {logout} from '@/utils/auth/auth.server'
import {validatePostRequest} from '@/utils/forms/forms.server'
import {redirect} from 'react-router'
import type {Route} from './+types/logout'

export async function loader() {
	return redirect('/login')
}

export async function action({request}: Route.ActionArgs) {
	await validatePostRequest(request)

	throw await logout({request})
}
