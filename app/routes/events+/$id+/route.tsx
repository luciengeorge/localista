import {invariantResponse} from '@epic-web/invariant'
import {EventType} from '@prisma/client'
import {Outlet} from 'react-router'
import {TruncatedText} from '~/components/truncated_text'
import {Badge} from '~/components/ui/badge'
import {useIsMobile} from '~/hooks/use-mobile'
import {action} from '~/routes/events+/$id+/index'
import {requireUser} from '~/utils/auth/auth.server'
import {prisma} from '~/utils/data/db.server'
import {getSemanticEventTypeName} from '~/utils/events/events'
import {type Route} from './+types/route'

export {action}

type LoaderReturnType = Awaited<ReturnType<typeof loader>>

export const handle = {
	breadcrumb: ({event}: {event: LoaderReturnType['event']}) => event.title,
	actions: (data: LoaderReturnType) => {
		const actions: {to: string; label: string; variant?: string}[] = [
			{
				to: `/events/${data.event.id}/edit`,
				label: 'edit event',
				variant: 'default',
			},
		]

		if (data.event.type === EventType.OWNED)
			actions.push({
				to: `/events/${data.event.id}?share=true`,
				label: 'share event',
			})

		return actions
	},
}

export async function loader({request, params}: Route.LoaderArgs) {
	await requireUser(request)
	const eventId = params.id
	invariantResponse(eventId, 'eventId is required', {status: 400})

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

export default function Id({loaderData}: Route.ComponentProps) {
	const isMobile = useIsMobile()
	const {event} = loaderData

	return (
		<div className="flex flex-col grow">
			<div className="flex gap-x-3 justify-between md:justify-start items-center mb-3">
				<h1 className="!mb-0">
					<TruncatedText maxLength={isMobile ? 15 : 25} text={event.title} />
				</h1>
				<Badge
					size="large"
					className="bg-gray-200 text-gray-700 !whitespace-nowrap"
				>
					{getSemanticEventTypeName(event.type)} Event
				</Badge>
			</div>
			<Outlet />
		</div>
	)
}
