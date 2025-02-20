import {Outlet, useLoaderData} from '@remix-run/react'

import {invariantResponse} from '@epic-web/invariant'
import {type LoaderFunctionArgs} from '@remix-run/node'
import {H1} from '~/components/h1'
import {TruncatedSpan} from '~/components/truncated_span'
import {Badge} from '~/components/ui/badge'
import {useIsMobile} from '~/hooks/use-mobile'
import {action} from '~/routes/events+/$id+/index'
import {requireUser} from '~/utils/auth.server'
import {prisma} from '~/utils/db.server'
import {getSemanticEventTypeName} from '~/utils/event/event'

export {action}

type LoaderReturnType = Awaited<ReturnType<typeof loader>>

export const handle = {
	breadcrumb: ({event}: {event: LoaderReturnType['event']}) => event.title,
	actions: (data: LoaderReturnType) => [
		{
			to: `/events/${data.event.id}/edit`,
			label: 'edit event',
			variant: 'default',
		},
		{
			to: `/events/${data.event.id}?share=true`,
			label: 'share event',
		},
	],
}

export async function loader({request, params}: LoaderFunctionArgs) {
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

export default function Id() {
	const isMobile = useIsMobile()
	const {event} = useLoaderData<typeof loader>()
	return (
		<>
			<div className="flex justify-between items-center mb-3">
				<H1>
					<TruncatedSpan maxLength={isMobile ? 15 : 20}>
						{event.title}
					</TruncatedSpan>
				</H1>
				<Badge size="large">{getSemanticEventTypeName(event.type)} Event</Badge>
			</div>
			<Outlet />
		</>
	)
}
