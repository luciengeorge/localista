import {invariantResponse} from '@epic-web/invariant'
import {
	type ActionFunctionArgs,
	type LinksFunction,
	type LoaderFunctionArgs,
	type MetaFunction,
} from '@remix-run/node'
import {useLoaderData} from '@remix-run/react'
import {convert} from 'html-to-text'
import calendarStylesheetUrl from '~/assets/stylesheets/calendar.css?url'
import {EventActions} from '~/components/event_actions'
import {EventDetails} from '~/components/event_details'
import {EventFloatingMenu} from '~/components/event_floating_menu'
import {ShareEventDialog} from '~/components/share_event_dialog'
import {sendEventCancelledEmailTask} from '~/tasks/send_event_cancelled_email_task'
import {requireUser} from '~/utils/auth.server'
import {redirectWithToast} from '~/utils/cookies/toast.server'
import {prisma} from '~/utils/db.server'
import {validatePostRequest} from '~/utils/forms.server'
import {getLocaleFromRequest} from '~/utils/misc'

export type LoaderReturnType = Awaited<ReturnType<typeof loader>>

export const EVENT_PATH_REGEX = /\/events\/(?<eventId>\w+)\/?.*/

export const meta: MetaFunction<typeof loader> = ({matches, data}) => {
	const parentMeta = matches
		.flatMap(match => match.meta ?? [])
		.filter(meta => !('title' in meta))
		.filter(
			meta =>
				'name' in meta &&
				!['og:title', 'description', 'og:description', 'og:url'].includes(
					meta.name as string,
				),
		)
	return [
		...parentMeta,
		{
			title: `${data?.event ? data.event.title : 'Not Found'} | Localista`,
		},
		{
			name: 'og:title',
			property: 'og:title',
			content: `${data?.event ? data.event.title : 'Not Found'} | Localista`,
		},
		{
			name: 'description',
			property: 'description',
			content: convert(
				data?.event.description ||
					'Localista is a CDP that combines AI, intelligent automation and proprietary access to data to generate immediate business value and significant ROI improvements for our customers.',
			),
		},
		{
			name: 'og:description',
			property: 'og:description',
			content: convert(
				data?.event.description ||
					'Localista is a CDP that combines AI, intelligent automation and proprietary access to data to generate immediate business value and significant ROI improvements for our customers.',
			),
		},
		{
			name: 'og:url',
			property: 'og:url',
			content: `https://app.localista.ai/events/${data?.event.id}`,
		},
	]
}

export const links: LinksFunction = () => {
	return [{rel: 'stylesheet', href: calendarStylesheetUrl}]
}

export async function loader({request, params}: LoaderFunctionArgs) {
	const id = params.id
	invariantResponse(id, 'Event ID is required', {status: 400})

	const {client, user} = await requireUser(request)
	const locale = getLocaleFromRequest(request)
	const event = await prisma.event.findUnique({
		where: {id, ...(user.admin ? {} : {clientId: client.id})},
		omit: {
			createdAt: true,
			updatedAt: true,
		},
		include: {
			user: {
				select: {
					firstName: true,
					lastName: true,
				},
			},
			address: {
				select: {
					street: true,
					street2: true,
					city: true,
					state: true,
					postalCode: true,
					country: true,
					latitude: true,
					longitude: true,
				},
			},
			_count: {
				select: {
					guests: true,
				},
			},
			image: {
				select: {
					id: true,
					variants: {
						select: {url: true},
					},
				},
			},
		},
	})
	invariantResponse(event, 'Event not found', {status: 404})

	return {event, locale, client, apiKey: process.env.GOOGLE_MAPS_API_KEY}
}

export async function action({request, params}: ActionFunctionArgs) {
	const id = params.id
	invariantResponse(id, 'Event ID is required', {status: 400})

	const {client} = await requireUser(request)
	await validatePostRequest(request)

	const event = await prisma.event
		.update({
			where: {id, clientId: client.id},
			data: {cancelledAt: new Date()},
			select: {
				id: true,
				startDate: true,
				endDate: true,
				title: true,
				description: true,
				externalLandingPageUrl: true,
				timezone: true,
				cancelledAt: true,
				draft: true,
				campaignSentAt: true,
				client: {
					select: {
						id: true,
						slug: true,
						defaultEmailAccount: {
							select: {
								email: true,
								accountId: true,
								user: {
									select: {
										firstName: true,
										lastName: true,
									},
								},
							},
						},
					},
				},
				user: {
					select: {
						firstName: true,
						lastName: true,
						email: true,
					},
				},
				address: {
					select: {
						street: true,
						street2: true,
						city: true,
						state: true,
						postalCode: true,
						country: true,
						latitude: true,
						longitude: true,
					},
				},
				guests: {
					select: {
						id: true,
						contact: {
							select: {
								email: true,
								firstName: true,
								lastName: true,
							},
						},
					},
				},
				image: {
					select: {
						id: true,
						variants: {
							select: {url: true},
						},
					},
				},
			},
		})
		.catch(async () => {
			throw await redirectWithToast('/events', {
				status: 'error',
				description: 'Failed to cancel the event',
			})
		})

	await sendEventCancelledEmailTask.batchTrigger(
		event.guests.map(guest => ({
			payload: {
				guest,
				event,
			},
		})),
	)

	return await redirectWithToast('/events', {
		status: 'success',
		description: 'The event has been successfully cancelled',
	})
}

export default function EventPDP() {
	const {event} = useLoaderData<typeof loader>()

	return (
		<>
			<ShareEventDialog />
			<div className="grid grid-cols-1 lg:grid-cols-8 gap-8">
				<div className="col-span-1 lg:col-span-5 2xl:col-span-4">
					<div className="border p-6 rounded-xl flex flex-col gap-3">
						<EventDetails event={event} />
					</div>
				</div>
				<div className="lg:col-span-3 2xl:col-span-4">
					<EventActions />
				</div>
				<EventFloatingMenu
					cancelled={!!event.cancelledAt}
					eventId={event.id}
					guestCount={event._count.guests}
					className="lg:hidden"
				/>
			</div>
		</>
	)
}
