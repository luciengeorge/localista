import {type LoaderFunctionArgs} from '@remix-run/node'
import {Outlet} from '@remix-run/react'
import {requireAdmin} from '~/utils/auth/auth.server'

export type LoaderReturnType = Awaited<ReturnType<typeof loader>>

export const handle = {
	breadcrumb: 'Admin',
}

export async function loader({request}: LoaderFunctionArgs) {
	const {user} = await requireAdmin(request)

	return {user}
}

export default function Admin() {
	return <Outlet />
}
