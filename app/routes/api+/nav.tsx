import {parseWithZod} from '@conform-to/zod'
import {
	type ActionFunctionArgs,
	data,
	type LoaderFunctionArgs,
} from '@remix-run/node'
import {z} from 'zod'
import {requireUser} from '~/utils/auth.server'
import {
	getNavbarExpirationDate,
	navbarStorage,
	navCookieKey,
} from '~/utils/cookies/navbar.server'
import {createToastHeaders} from '~/utils/cookies/toast.server'
import {validatePostRequest} from '~/utils/forms.server'

export const NavbarSchema = z.object({
	collapsed: z.enum(['true', 'false']).transform(value => value === 'true'),
})

export const navbarFetcherKey = 'navbarCollapsed'

export async function loader({request}: LoaderFunctionArgs) {
	await requireUser(request)
	const navbarSession = await navbarStorage.getSession(
		request.headers.get('cookie'),
	)
	const navbarCollapsed = navbarSession.get(navCookieKey) as boolean
	return {navbarCollapsed}
}

export async function action({request}: ActionFunctionArgs) {
	await requireUser(request)
	const formData = await validatePostRequest(request)
	const submission = parseWithZod(formData, {schema: NavbarSchema})
	if (submission.status !== 'success') {
		return data(
			{
				status: 'error',
				result: submission.reply(),
			} as const,
			{
				status: submission.status === 'error' ? 400 : 200,
				headers: await createToastHeaders({
					status: 'error',
					title: 'Error',
					description: 'Something went wrong',
				}),
			},
		)
	}
	const {collapsed} = submission.value
	const navbarSession = await navbarStorage.getSession(
		request.headers.get('cookie'),
	)
	navbarSession.set(navCookieKey, collapsed)
	return data(
		{
			status: 'success',
			result: submission,
		} as const,
		{
			headers: {
				'set-cookie': await navbarStorage.commitSession(navbarSession, {
					expires: getNavbarExpirationDate(),
				}),
			},
		},
	)
}
