import {invariantResponse} from '@epic-web/invariant'
import {
	Outlet,
	redirect,
	useLocation,
	type LoaderFunctionArgs,
} from 'react-router'
import {Link} from '~/components/ui/link'
import {ScrollArea} from '~/components/ui/scroll-area'
import {prisma} from '~/utils/data/db.server'
import {cn} from '~/utils/misc/misc'
import type {Route} from './+types/route'

export const handle = {
	breadcrumb: 'Analytics',
}

export function meta({data, matches}: Route.MetaArgs) {
	const parentMeta = matches
		.flatMap(match => (match?.id === 'root' ? (match.meta ?? []) : []))
		.filter(
			meta =>
				!('title' in meta) &&
				'name' in meta &&
				!['og:title', 'og:url'].includes(meta.name as string),
		)

	return [
		...parentMeta,
		{
			title: `${data?.event ? data.event.title + ' Analytics' : 'Not Found'} | Localista`,
		},
		{
			name: 'og:title',
			property: 'og:title',
			content: `${data?.event ? data.event.title + ' Analytics' : 'Not Found'} | Localista`,
		},
		{
			name: 'og:url',
			property: 'og:url',
			content: `https://app.localista.ai/events/${data?.event.id}/analytics`,
		},
	]
}

export async function loader({request, params}: LoaderFunctionArgs) {
	const {id} = params
	invariantResponse(id, 'Missing event ID', {status: 400})

	const url = new URL(request.url)
	const isExactPath = url.pathname === `/events/${id}/analytics`

	if (isExactPath) {
		return redirect(`/events/${id}/analytics/event`)
	}

	const event = await prisma.event.findUnique({
		where: {id},
		select: {
			id: true,
			title: true,
			type: true,
			eventConfig: {
				select: {
					bgColor: true,
				},
			},
		},
	})
	invariantResponse(event, 'Event not found', {status: 404})

	return {
		event,
		eventId: event.id,
		eventConfig: event.eventConfig,
	}
}

export default function EventAnalyticsRoute({
	loaderData,
}: Route.ComponentProps) {
	const {event} = loaderData
	const {pathname} = useLocation()

	const routes = [
		{
			title: 'General Analytics',
			to: `/events/${event.id}/analytics/event`,
		},
		{
			title: 'Landing Page',
			to: `/events/${event.id}/analytics/pages/landing`,
		},
		{
			title: 'Registration Page',
			to: `/events/${event.id}/analytics/pages/register`,
		},
	]

	return (
		<div className="flex flex-col">
			<div className="mb-2">
				<h1 className="font-unbounded">Analytics</h1>
				<h2 className="text-base font-heading uppercase">
					See how your event is performing
				</h2>
			</div>
			<ScrollArea className="my-2" dir="ltr">
				<div className="w-full flex items-center gap-x-2">
					{routes.map(route => (
						<Link
							key={route.to}
							prefetch="intent"
							to={route.to}
							variant="default"
							className={cn({
								'!bg-accent text-accent-foreground !border-foreground':
									pathname === route.to,
							})}
						>
							{route.title}
						</Link>
					))}
				</div>
			</ScrollArea>
			<Outlet />
		</div>
	)
}
