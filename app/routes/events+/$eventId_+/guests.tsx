import {invariantResponse} from '@epic-web/invariant'
import {
	json,
	redirect,
	type ActionFunctionArgs,
	type LoaderFunctionArgs,
} from '@remix-run/node'
import {useLoaderData} from '@remix-run/react'
import {safeRedirect} from 'remix-utils/safe-redirect'
import {GuestRow} from '~/components/guest_row'
import {
	Table,
	TableBody,
	TableHead,
	TableHeader,
	TableRow,
} from '~/components/ui/table'
import {requireUser} from '~/utils/auth.server'
import {contactsCookieKey, contactsStorage} from '~/utils/crm.server'
import {prisma} from '~/utils/db.server'
import {validatePostRequest} from '~/utils/forms.server'
import {combineHeaders, getReferrerRoute} from '~/utils/misc'
import {createToastHeaders, redirectWithToast} from '~/utils/toast.server'

export async function loader({request, params}: LoaderFunctionArgs) {
	await requireUser(request)
	const eventId = params.eventId
	invariantResponse(eventId, 'No event id provided', {status: 400})

	const event = await prisma.event.findUnique({
		where: {id: eventId},
		select: {
			id: true,
		},
	})
	invariantResponse(event, 'Event not found', {status: 404})

	const guests = await prisma.guest.findMany({
		where: {
			eventId: eventId,
		},
		select: {
			id: true,
			rsvp: true,
			contact: {
				select: {
					firstName: true,
					lastName: true,
					email: true,
					image: {
						select: {
							id: true,
							variants: {
								select: {
									url: true,
								},
							},
						},
					},
				},
			},
		},
	})

	const redirectTo = new URLSearchParams({
		redirectTo: `/events/${eventId}/guests`,
	})

	if (guests.length === 0) {
		redirectTo.set('eventId', eventId)
		const contactsLink = ['/contacts', redirectTo].join('?')
		throw redirect(contactsLink)
	}

	return json({
		guests,
	})
}

export async function action({request, params}: ActionFunctionArgs) {
	const {client} = await requireUser(request)
	const formData = await validatePostRequest(request)

	const eventId = params.eventId
	invariantResponse(eventId, 'No event id provided', {status: 400})
	const referrer = getReferrerRoute(request)

	const event = await prisma.event.findUnique({
		where: {id: eventId, clientId: client.id},
		select: {id: true, title: true},
	})
	invariantResponse(event, 'Event not found', {status: 404})

	const contactsSession = await contactsStorage.getSession(
		request.headers.get('cookie'),
	)
	const selectedContactIds = (
		contactsSession.get(contactsCookieKey)
			? JSON.parse(contactsSession.get(contactsCookieKey))
			: []
	) as Array<string>

	const result = await prisma.guest
		.createMany({
			data: selectedContactIds.map(contactId => ({
				contactId,
				eventId,
			})),
			skipDuplicates: true,
		})
		.catch(async () => {
			throw await redirectWithToast(referrer, {
				status: 'error',
				title: 'Error',
				description: 'Something went wrong',
			})
		})

	const redirectTo = formData.get('redirectTo')
	const toast = {
		status: 'success',
		title: 'Guests added',
		description: `${result.count} guest${result.count === 1 ? '' : 's'} added to your ${event.title} event`,
	} as const

	if (redirectTo && safeRedirect(redirectTo)) {
		return await redirectWithToast(safeRedirect(redirectTo), toast, {
			headers: {
				'set-cookie': await contactsStorage.destroySession(contactsSession),
			},
		})
	}

	return json({status: 'success', result} as const, {
		headers: combineHeaders(await createToastHeaders(toast), {
			'set-cookie': await contactsStorage.destroySession(contactsSession),
		}),
	})
}

export default function Guests() {
	const {guests} = useLoaderData<typeof loader>()

	return (
		<div className="flex flex-col h-full">
			<h1 className="mb-10">Your guests</h1>
			<div className="myt-8 relative flex flex-col">
				<div className="flow-root">
					<div className="inline-block min-w-full align-middle table-wrapper">
						<Table className="table-spacing w-full border-collapse">
							<TableHeader>
								<TableRow>
									<TableHead className="th" scope="col">
										<span className="sr-only">Photo</span>
									</TableHead>
									<TableHead className="th" scope="col">
										Name
									</TableHead>
									<TableHead className="th" scope="col">
										Email
									</TableHead>
									<TableHead className="th" scope="col">
										RSVP
									</TableHead>
									<TableHead className="th" scope="col">
										<span className="sr-only">actions</span>
									</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{guests.map(guest => (
									<GuestRow key={guest.id} guest={guest} />
								))}
							</TableBody>
						</Table>
					</div>
				</div>
			</div>
		</div>
	)
}
