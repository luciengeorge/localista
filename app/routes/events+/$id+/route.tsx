import EventCancel from '@/components/events/details/cancel'
import EventStatusBadge from '@/components/events/details/status-badge'
import {TruncatedText} from '@/components/truncated_text'
import {Link} from '@/components/ui/link'
import {requireUser} from '@/utils/auth/auth.server'
import {redirectWithToast} from '@/utils/cookies/toast.server'
import {prisma} from '@/utils/data/db.server'
import {validatePostRequest} from '@/utils/forms/forms.server'
import {invariantResponse} from '@epic-web/invariant'
import {LinkBackwardIcon} from '@hugeicons/react'
import {parseAsBoolean, useQueryState} from 'nuqs'
import {Outlet, redirect} from 'react-router'
import {type Route} from './+types/route'

export async function action({request, params}: Route.ActionArgs) {
	const id = params.id
	invariantResponse(id, 'Event ID is required', {status: 400})

	const {client} = await requireUser(request)
	await validatePostRequest(request)

	await prisma.event
		.update({
			where: {id, clientId: client.id},
			data: {cancelledAt: new Date()},
		})
		.catch(async () => {
			throw await redirectWithToast('/events', {
				status: 'error',
				description: 'Failed to cancel the event',
			})
		})

	return await redirectWithToast('/events', {
		status: 'success',
		description: 'The event has been successfully cancelled',
	})
}

export const EVENT_PATH_REGEX = /\/events\/(?!p\/)(?<eventId>\w+)\/?.*/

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
			to: `/events/${data.event.id}/pages?confirmCancelOpen=true`,
			label: 'cancel event',
			variant: 'link-destructive',
		},
	],
	menuLinks: ({event}: LoaderReturnType) => {
		return [
			{
				label: 'Edit',
				to: `/events/${event.id}/edit`,
			},
			{
				label: 'Design',
				to: `/events/${event.id}/pages`,
			},
			{
				label: 'Manage',
				to: `/events/${event.id}/guests`,
			},
			{
				label: 'Communicate',
				to: `/events/${event.id}/communication/summary`,
				active: (pathname: string) => pathname.includes('communication'),
			},
			{
				label: 'Track',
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
			<EventStatusBadge event={event} />
			<h2 className="!my-0 text-xs md:text-sm whitespace-nowrap">
				<TruncatedText maxLength={15} text={event.title} />
			</h2>
		</div>
	),
}

export async function loader({request, params}: Route.LoaderArgs) {
	const {client} = await requireUser(request)
	const eventId = params.id
	invariantResponse(eventId, 'eventId is required', {status: 400})

	const url = new URL(request.url)
	const isExactPath = url.pathname === `/events/${eventId}`

	if (isExactPath) {
		return redirect(`/events/${eventId}/pages`)
	}

	const event = await prisma.event.findUnique({
		where: {id: eventId},
		select: {
			title: true,
			type: true,
			id: true,
			draft: true,
			description: true,
			externalLandingPageUrl: true,
			cancelledAt: true,
		},
	})
	invariantResponse(event, 'event not found', {status: 404})

	return {event, client}
}

export default function EventRoute({loaderData}: Route.ComponentProps) {
	const {event} = loaderData
	const [confirmCancelOpen, setConfirmCancelOpen] = useQueryState(
		'confirmCancelOpen',
		parseAsBoolean,
	)

	return (
		<div className="flex flex-col h-full">
			<EventCancel
				open={confirmCancelOpen ?? false}
				setOpen={(open: boolean) => setConfirmCancelOpen(open ?? null)}
				eventId={event.id}
			/>
			<Outlet />
		</div>
	)
}
