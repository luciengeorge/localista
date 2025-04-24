import {invariantResponse} from '@epic-web/invariant'
import {Outlet, redirect, type LoaderFunctionArgs} from 'react-router'
import {prisma} from '~/utils/data/db.server'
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

export default function EventAnalyticsRoute() {
	return <Outlet />
}
