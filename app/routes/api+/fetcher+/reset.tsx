import { type ActionFunctionArgs } from 'react-router';
import {requireUser} from '~/utils/auth.server'

export async function action({request}: ActionFunctionArgs) {
	await requireUser(request)
	return {}
}
