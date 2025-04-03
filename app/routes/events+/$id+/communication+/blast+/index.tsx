import {MailOpenIcon, UserGroupIcon, ZapIcon} from '@hugeicons/react'
import {EmptyState} from '~/components/empty-state'

import {invariantResponse} from '@epic-web/invariant'
import {TemplateType} from '@prisma/client'
import {type LoaderFunctionArgs} from '@remix-run/node'
import {useLoaderData} from '@remix-run/react'
import {requireUser} from '~/utils/auth/auth.server'
import {prisma} from '~/utils/data/db.server'

export async function loader({request, params}: LoaderFunctionArgs) {
	const {client} = await requireUser(request)
	const {id: eventId} = params
	invariantResponse(eventId, 'Event ID is required', {status: 400})

	const event = await prisma.event.findUniqueOrThrow({
		where: {
			id: eventId,
			clientId: client.id,
		},
		select: {
			templates: {
				where: {
					type: TemplateType.BLAST,
				},
				select: {id: true},
			},
		},
	})
	return {event}
}

export default function BlastIndex() {
	const {event} = useLoaderData<typeof loader>()

	return (
		<div className="flex flex-col items-center justify-center">
			<EmptyState
				title={
					event.templates.length > 0
						? 'Select a blast email'
						: 'No blast emails'
				}
				description={
					event.templates.length > 0
						? 'Select a blast email to preview and send the email'
						: 'Create a new blast email to send to your guests'
				}
				icons={[MailOpenIcon, ZapIcon, UserGroupIcon]}
				action={
					event.templates.length > 0
						? undefined
						: {
								type: 'link',
								to: './new',
								label: 'Create blast email',
								className: 'h-auto text-wrap',
							}
				}
			/>
		</div>
	)
}
