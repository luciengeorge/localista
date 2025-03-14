import {invariantResponse} from '@epic-web/invariant'
import {type LoaderFunctionArgs} from '@remix-run/node'
import {Outlet, useParams} from '@remix-run/react'
import {useQueryState} from 'nuqs'
import {Error} from '~/components/error'
import {prisma} from '~/utils/data/db.server'
import {serialize} from '../../guests'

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

export function ErrorBoundary() {
	const [query] = useQueryState('q')
	const [tab] = useQueryState('tab')
	const {id} = useParams()
	return (
		<Error statusCode={404}>
			<Error.Title>Guest not found</Error.Title>
			<Error.Message>The guest you're looking for doesn't exist</Error.Message>
			<Error.CTA to={`/events/${id}/guests${serialize({q: query, tab})}`}>
				Go back to your guest list
			</Error.CTA>
		</Error>
	)
}
