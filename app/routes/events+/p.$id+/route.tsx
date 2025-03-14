import {invariantResponse} from '@epic-web/invariant'
import {EventType} from '@prisma/client'
import {type LoaderFunctionArgs} from '@remix-run/node'
import {Link, Outlet, useLoaderData} from '@remix-run/react'
import {Logo} from '~/components/icons/logo'
import {prisma} from '~/utils/data/db.server'

export const EVENT_PUBLIC_PATH_REGEX = /^\/events\/p\/(?<eventId>\w+)(\/.*)?$/

export async function loader({params}: LoaderFunctionArgs) {
	const id = params.id

	invariantResponse(id, 'Invalid event ID', {status: 400})

	const event = await prisma.event.findUnique({
		where: {id},
		select: {
			type: true,
			eventConfig: {
				select: {
					bgColor: true,
				},
			},
		},
	})
	invariantResponse(event, 'Event not found', {status: 404})

	invariantResponse(event.type === EventType.OWNED, 'No event pages found', {
		status: 404,
	})

	return {
		eventConfig: event.eventConfig,
	}
}

export default function PublicEventPathBase() {
	const {eventConfig} = useLoaderData<typeof loader>()

	return (
		<div className="w-full flex justify-center relative">
			<Link to="https://www.localista.ai" target="_blank">
				<span className="sr-only">Localista</span>
				<Logo
					className="hidden md:block fixed top-6 left-6"
					bgColor={eventConfig?.bgColor}
				/>
			</Link>
			<Outlet />
		</div>
	)
}
