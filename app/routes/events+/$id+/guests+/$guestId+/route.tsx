import {invariantResponse} from '@epic-web/invariant'
import {type LoaderFunctionArgs} from '@remix-run/node'
import {Outlet} from '@remix-run/react'
import {prisma} from '~/utils/db.server'

type LoaderReturnType = Awaited<ReturnType<typeof loader>>

export const handle = {
	breadcrumb: (data: LoaderReturnType) =>
		data?.guest
			? `${data.guest.contact.firstName} ${data.guest.contact.lastName}`
			: '',
}

export async function loader({params}: LoaderFunctionArgs) {
	const guestId = params.guestId
	invariantResponse(guestId, 'Guest ID is required', {status: 400})

	const guest = await prisma.guest.findUnique({
		where: {id: guestId},
		select: {
			id: true,
			contact: {
				select: {
					firstName: true,
					lastName: true,
				},
			},
		},
	})
	invariantResponse(guest, 'Guest not found', {status: 404})

	return {guest}
}

export default function GuestID() {
	return <Outlet />
}
