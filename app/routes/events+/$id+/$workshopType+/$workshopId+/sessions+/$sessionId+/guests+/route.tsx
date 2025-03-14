import {Outlet, useLoaderData, useLocation, useNavigate} from '@remix-run/react'
import {useEffect, useState} from 'react'

import {invariantResponse} from '@epic-web/invariant'
import {type LoaderFunctionArgs} from '@remix-run/node'
import {
	ResponsiveSheet,
	ResponsiveSheetContent,
} from '~/components/ui/responsive-sheet'
import {prisma} from '~/utils/data/db.server'
import {WorkshopTypeSchema} from '../../../../route'

export async function loader({params}: LoaderFunctionArgs) {
	const {sessionId, workshopType} = params
	invariantResponse(sessionId, 'Session ID is required', {status: 400})

	const type = WorkshopTypeSchema.parse(workshopType)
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

	return {session, type}
}

export default function WorkshopSessionGuestsRoute() {
	const {session, type} = useLoaderData<typeof loader>()
	const {pathname} = useLocation()
	const [open, setOpen] = useState(pathname.includes('guests'))
	const navigate = useNavigate()

	useEffect(() => {
		setOpen(pathname.includes('guests'))
	}, [pathname])
	return (
		<ResponsiveSheet
			open={open}
			onOpenChange={open => {
				if (!open) {
					navigate(
						`/events/${session.workshop.eventId}/${type}/${session.workshop.id}/sessions/${session.id}`,
						{
							preventScrollReset: true,
						},
					)
				}
			}}
		>
			<ResponsiveSheetContent
				forceMount
				className="height-95 md:!h-auto flex flex-col"
			>
				<Outlet />
			</ResponsiveSheetContent>
		</ResponsiveSheet>
	)
}
