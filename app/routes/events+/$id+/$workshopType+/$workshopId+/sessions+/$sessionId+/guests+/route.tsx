import {useEffect, useState} from 'react'
import {Outlet, useLocation, useNavigate} from 'react-router'

import {
	ResponsiveSheet,
	ResponsiveSheetContent,
} from '@/components/ui/responsive-sheet'
import {prisma} from '@/utils/data/db.server'
import {invariantResponse} from '@epic-web/invariant'
import {WorkshopTypeSchema} from '../../../../route'
import type {Route} from './+types/route'

export async function loader({params}: Route.LoaderArgs) {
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

export default function WorkshopSessionGuestsRoute({
	loaderData,
}: Route.ComponentProps) {
	const {session, type} = loaderData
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
				className="height-95 flex flex-col md:!h-auto"
			>
				<Outlet />
			</ResponsiveSheetContent>
		</ResponsiveSheet>
	)
}
