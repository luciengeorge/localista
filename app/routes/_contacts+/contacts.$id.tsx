import {type MetaFunction, Outlet} from '@remix-run/react'

import {invariantResponse} from '@epic-web/invariant'
import {type LoaderFunctionArgs} from '@remix-run/node'
import {requireUser} from '~/utils/auth.server'
import {prisma} from '~/utils/db.server'

type LoaderReturnType = Awaited<ReturnType<typeof loader>>

export const handle = {
	breadcrumb: (data: LoaderReturnType) => `${data.contact.firstName}`,
}

export const meta: MetaFunction = () => []

export async function loader({request, params}: LoaderFunctionArgs) {
	await requireUser(request)
	const {id} = params
	invariantResponse(id, 'Contact ID is required', {status: 400})

	const contact = await prisma.contact.findUnique({
		where: {id},
		select: {firstName: true},
	})
	invariantResponse(contact, 'Contact not found', {status: 404})

	return {contact}
}

export default function Contact() {
	return <Outlet />
}
