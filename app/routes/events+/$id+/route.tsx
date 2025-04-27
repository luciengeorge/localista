import {invariantResponse} from '@epic-web/invariant'
import {LinkBackwardIcon} from '@hugeicons/react'
import {EventType} from '@prisma/client'
import {Outlet, redirect} from 'react-router'
import {TruncatedText} from '~/components/truncated_text'
import {Link} from '~/components/ui/link'
import {action} from '~/routes/events+/$id+/index'
import {requireUser} from '~/utils/auth/auth.server'
import {prisma} from '~/utils/data/db.server'
import {getSemanticEventTypeName} from '~/utils/events/events'
import {type Route} from './+types/route'

export {action}

type LoaderReturnType = Exclude<Awaited<ReturnType<typeof loader>>, Response>

export const handle = {
	breadcrumb: ({event}: LoaderReturnType) => event.title,
	actions: ({event}: LoaderReturnType) => {
		const actions: {to: string; label: string; variant?: string}[] = [
			{
				to: `/events/${event.id}/edit`,
				label: 'edit event',
				variant: 'default',
			},
		]

		if (event.type === EventType.OWNED)
			actions.push({
				to: `/events/${event.id}?share=true`,
				label: 'share event',
			})

		return actions
	},
	menuLinks: ({event}: LoaderReturnType) => {
		return [
			{
				label: 'Events Page',
				to: `/events/${event.id}/pages/landing`,
			},
			{
				label: 'Forms',
				to: `/events/${event.id}/pages/form`,
			},
			{
				label: 'Guests',
				to: `/events/${event.id}/guests`,
			},
			{
				label: 'Communications',
				to: `/events/${event.id}/communication/summary`,
				active: (pathname: string) => pathname.includes('communication'),
			},
			{
				label: 'Analytics',
				to: `/events/${event.id}/analytics`,
				active: (pathname: string) => pathname.includes('analytics'),
			},
		]
	},
	left: () => (
		<Link
			to={`/events`}
			size="xs"
			className="flex items-center !gap-x-1 group text-xs text-muted-foreground fill-muted-foreground hover:fill-primary"
		>
			<LinkBackwardIcon className="size-3 fill-inherit" />
			All Events
		</Link>
	),
	right: ({event}: LoaderReturnType) => (
		<div className="flex flex-row items-center gap-x-2">
			<h2 className="!my-0 text-xs md:text-sm whitespace-nowrap">
				<TruncatedText maxLength={15} text={event.title} />
			</h2>
			<span className="text-xxs text-muted-foreground whitespace-nowrap uppercase mt-[2px]">
				{getSemanticEventTypeName(event.type)} Event
			</span>
		</div>
	),
}

export async function loader({request, params}: Route.LoaderArgs) {
	await requireUser(request)
	const eventId = params.id
	invariantResponse(eventId, 'eventId is required', {status: 400})

	const url = new URL(request.url)
	const isExactPath = url.pathname === `/events/${eventId}`

	if (isExactPath) {
		return redirect(`/events/${eventId}/pages/landing`)
	}

	const event = await prisma.event.findUnique({
		where: {id: eventId},
		select: {
			title: true,
			type: true,
			id: true,
		},
	})
	invariantResponse(event, 'event not found', {status: 404})

	return {event}
}

export default function EventRoute({loaderData}: Route.ComponentProps) {
	return (
		<div className="flex flex-col">
			<Outlet />
		</div>
	)
}
