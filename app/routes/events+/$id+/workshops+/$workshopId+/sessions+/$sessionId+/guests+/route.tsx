import {Outlet, useLoaderData, useLocation, useNavigate} from '@remix-run/react'
import {useEffect, useState} from 'react'
import {Sheet, SheetContent} from '~/components/ui/sheet'
import {useIsMobile} from '~/hooks/use_mobile'

import {invariantResponse} from '@epic-web/invariant'
import {type LoaderFunctionArgs} from '@remix-run/node'
import {prisma} from '~/utils/db.server'

export async function loader({params}: LoaderFunctionArgs) {
	const {sessionId} = params
	invariantResponse(sessionId, 'Session ID is required', {status: 400})

	const session = await prisma.workshopSession.findUnique({
		where: {id: sessionId},
		select: {
			id: true,
			workshop: {
				select: {
					id: true,
					eventId: true,
				},
			},
		},
	})
	invariantResponse(session, 'Session not found', {status: 404})

	return {session}
}

export default function WorkshopSessionGuestsRoute() {
	const {session} = useLoaderData<typeof loader>()
	const isMobile = useIsMobile()
	const {pathname} = useLocation()
	const [open, setOpen] = useState(pathname.includes('guests'))
	const navigate = useNavigate()

	useEffect(() => {
		setOpen(pathname.includes('guests'))
	}, [pathname])
	return (
		<Sheet
			open={open}
			onOpenChange={open => {
				if (!open) {
					navigate(
						`/events/${session.workshop.eventId}/workshops/${session.workshop.id}/sessions/${session.id}`,
						{
							preventScrollReset: true,
						},
					)
				}
			}}
		>
			<SheetContent side={isMobile ? 'bottom' : 'right'} forceMount>
				<Outlet />
			</SheetContent>
		</Sheet>
	)
}
