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
			logo: {
				select: {
					variants: {
						select: {
							url: true,
						},
					},
				},
			},
		},
	})
	invariantResponse(event, 'Event not found', {status: 404})

	const logoUrl = event.logo?.variants[0].url

	invariantResponse(event.type === EventType.OWNED, 'No event pages found', {
		status: 404,
	})

	return {
		eventConfig: event.eventConfig,
		logoUrl,
	}
}

export default function PublicEventPathBase() {
	const {eventConfig, logoUrl} = useLoaderData<typeof loader>()

	return (
		<div className="w-full flex justify-center relative">
			{logoUrl ? (
				<img
					src={logoUrl}
					alt="Custom event logo"
					className="hidden md:block fixed top-6 left-6 size-[50px] rounded-md object-cover"
				/>
			) : (
				<Link to="https://www.localista.ai" target="_blank">
					<span className="sr-only">Localista</span>
					<Logo
						className="hidden md:block fixed top-6 left-6"
						bgColor={eventConfig?.bgColor}
					/>
				</Link>
			)}
			<Outlet />
		</div>
	)
}
