import EventCancel from '@/components/events/details/cancel'
import EventStatusBadge from '@/components/events/details/status-badge'
import {TruncatedText} from '@/components/truncated_text'
import {Link} from '@/components/ui/link'
import {action} from '@/routes/events+/$id+/index'
import {requireUser} from '@/utils/auth/auth.server'
import {prisma} from '@/utils/data/db.server'
import {getSemanticEventTypeName} from '@/utils/events/events'
import {invariantResponse} from '@epic-web/invariant'
import {LinkBackwardIcon} from '@hugeicons/react'
import {parseAsBoolean, useQueryState} from 'nuqs'
import {Outlet, redirect} from 'react-router'
import {type Route} from './+types/route'

export {action}

type LoaderReturnType = Exclude<Awaited<ReturnType<typeof loader>>, Response>

export const handle = {
	breadcrumb: ({event}: LoaderReturnType) => event.title,
	actions: (data: LoaderReturnType) => [
		{
			to: `/events/${data.event.id}/edit`,
			label: 'edit event',
			variant: 'link',
		},
		{
			to: `/events/${data.event.id}/pages/landing?confirmCancelOpen=true`,
			label: 'cancel event',
			variant: 'link-destructive',
		},
	],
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
			<div className="flex flex-col">
				<h2 className="!my-0 text-xs md:text-sm whitespace-nowrap">
					<TruncatedText maxLength={15} text={event.title} />
				</h2>
				<span className="text-xxs text-muted-foreground whitespace-nowrap uppercase -mt-[4px]">
					{getSemanticEventTypeName(event.type)} Event
				</span>
			</div>
			<EventStatusBadge event={event} />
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
			draft: true,
			cancelledAt: true,
		},
	})
	invariantResponse(event, 'event not found', {status: 404})

	return {event}
}

export default function EventRoute({loaderData}: Route.ComponentProps) {
	const {event} = loaderData
	const [confirmCancelOpen, setConfirmCancelOpen] = useQueryState(
		'confirmCancelOpen',
		parseAsBoolean,
	)

	return (
		<div className="flex flex-col">
			<EventCancel
				open={confirmCancelOpen ?? false}
				setOpen={(open: boolean) => setConfirmCancelOpen(open ?? null)}
				eventId={event.id}
			/>
			<Outlet />
		</div>
	)
}
