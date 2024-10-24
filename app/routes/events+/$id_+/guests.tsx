import {invariantResponse} from '@epic-web/invariant'
import {ArrowLeft01Icon} from '@hugeicons/react'
import {
	type ActionFunctionArgs,
	type LoaderFunctionArgs,
	type MetaFunction,
} from '@remix-run/node'
import {Link, useLoaderData} from '@remix-run/react'
import diff from 'arr-diff'
import {useEffect, useRef, useState} from 'react'
import {safeRedirect} from 'remix-utils/safe-redirect'
import {GuestRow} from '~/components/guest_row'
import {GuestsBulkActions} from '~/components/guests_bulk_actions'
import {H1} from '~/components/h1'
import {SearchForm} from '~/components/search_form'
import {buttonVariants} from '~/components/ui/button'
import {
	Table,
	TableBody,
	TableHead,
	TableHeader,
	TableRow,
} from '~/components/ui/table'
import {upsertCommunicationTask} from '~/tasks/upsert_communication_task'
import {requireUser} from '~/utils/auth.server'
import {contactsCookieKey, contactsStorage} from '~/utils/cookies/crm.server'
import {redirectWithToast} from '~/utils/cookies/toast.server'
import {prisma} from '~/utils/db.server'
import {validatePostRequest} from '~/utils/forms.server'
import {cn, computeNewIds, getReferrerRoute} from '~/utils/misc'

export const meta: MetaFunction<typeof loader> = ({matches, data}) => {
	const parentMeta = matches
		.flatMap(match => match.meta ?? [])
		.filter(meta => !('title' in meta))
		.filter(
			meta =>
				'name' in meta && !['og:title', 'og:url'].includes(meta.name as string),
		)
	return [
		...parentMeta,
		{
			title: `${data?.event ? 'Guests for  ' + data.event.title : 'Not Found'} | Localista`,
		},
		{
			name: 'og:title',
			property: 'og:title',
			content: `${data?.event ? 'Guests for  ' + data.event.title : 'Not Found'} | Localista`,
		},
		{
			name: 'og:url',
			property: 'og:url',
			content: `https://app.localista.ai/events/${data?.event.id}/guests`,
		},
	]
}

export async function loader({request, params}: LoaderFunctionArgs) {
	await requireUser(request)
	const eventId = params.id
	invariantResponse(eventId, 'No event id provided', {status: 400})

	const event = await prisma.event.findUnique({
		where: {id: eventId},
		select: {
			id: true,
			title: true,
		},
	})
	invariantResponse(event, 'Event not found', {status: 404})

	const url = new URL(request.url)
	const searchParams = url.searchParams
	const searchQuery = searchParams.get('q')
	const filter = searchQuery
		? {
				contact: {
					OR: [
						{firstName: {search: searchQuery}},
						{lastName: {search: searchQuery}},
						{email: {search: searchQuery}},
						{instagramHandle: {search: searchQuery}},
					],
				},
			}
		: {}
	const guests = await prisma.guest.findMany({
		where: {
			eventId: eventId,
			...filter,
		},
		select: {
			id: true,
			rsvp: true,
			channel: true,
			contact: {
				select: {
					id: true,
					firstName: true,
					lastName: true,
					email: true,
					instagramHandle: true,
					phone: true,
					preferredCommunicationChannel: true,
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

	return {
		guests,
		eventId,
		event,
	}
}

export async function action({request, params}: ActionFunctionArgs) {
	const {client} = await requireUser(request)
	const formData = await validatePostRequest(request)

	const eventId = params.id
	invariantResponse(eventId, 'No event id provided', {status: 400})
	const referrer = getReferrerRoute(request)

	const event = await prisma.event.findUnique({
		where: {id: eventId, clientId: client.id},
		select: {
			id: true,
			title: true,
			templates: {
				select: {
					id: true,
					channel: true,
					type: true,
					relativeness: true,
					days: true,
					timeRelation: true,
					reference: true,
					sendAt: true,
				},
			},
		},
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
	const contacts = await prisma.contact.findMany({
		where: {
			id: {
				in: selectedContactIds,
			},
		},
		select: {
			id: true,
			preferredCommunicationChannel: true,
		},
	})

	const guests = await prisma.guest
		.createManyAndReturn({
			data: contacts.map(contact => ({
				contactId: contact.id,
				eventId,
				channel: contact.preferredCommunicationChannel,
			})),
			select: {
				id: true,
				channel: true,
			},
			skipDuplicates: true,
		})
		.catch(async e => {
			console.error(e)
			throw await redirectWithToast(referrer, {
				status: 'error',
				title: 'Error',
				description: 'Something went wrong',
			})
		})

	if (event.templates.length > 0 && guests.length > 0) {
		await Promise.all(
			event.templates.map(template => {
				return upsertCommunicationTask.batchTrigger(
					guests
						.filter(guest => guest.channel === template.channel)
						.map(guest => ({
							payload: {
								guestId: guest.id,
								template,
								channel: template.channel,
								type: template.type,
							},
						})),
				)
			}),
		)
	}

	const redirectTo = formData.get('redirectTo')
	const toast = {
		status: guests.length === 0 ? 'info' : 'success',
		title: guests.length === 0 ? 'No contacts added' : 'Contacts added',
		description:
			guests.length === 0
				? `Contacts are already on the guest list`
				: `${guests.length} guest${guests.length === 1 ? '' : 's'} added to your ${event.title} event`,
	} as const

	if (redirectTo && safeRedirect(redirectTo)) {
		return await redirectWithToast(safeRedirect(redirectTo), toast, {
			headers: {
				'set-cookie': await contactsStorage.destroySession(contactsSession),
			},
		})
	}

	return await redirectWithToast(`/contacts`, toast)
}

export default function Guests() {
	const {guests, eventId} = useLoaderData<typeof loader>()
	const [indeterminate, setIndeterminate] = useState(false)
	const [checked, setChecked] = useState(false)
	const [selectedGuestIds, setSelectedGuestIds] = useState<Set<string>>(
		new Set(),
	)
	const checkbox = useRef<HTMLInputElement>(null)
	const guestIds = guests.map(guest => guest.id)

	function toggleAll() {
		const newIds = computeNewIds({
			checked,
			indeterminate,
			selectedIds: selectedGuestIds,
			ids: guestIds,
		})
		setSelectedGuestIds(newIds)
		setChecked(!checked && !indeterminate)
		setIndeterminate(false)
	}

	useEffect(() => {
		if (!checkbox.current) return

		const isIndeterminate =
			selectedGuestIds.size > 0 && selectedGuestIds.size < guests.length
		setChecked(
			diff(guestIds, [...selectedGuestIds])?.length === 0 && guests.length > 0,
		)
		setIndeterminate(isIndeterminate)
		checkbox.current.indeterminate = isIndeterminate
	}, [guestIds, guests.length, selectedGuestIds])

	useEffect(() => {
		const allSelectedInGuests = Array.from(selectedGuestIds).every(id =>
			guests.some(guest => guest.id === id),
		)
		if (!allSelectedInGuests) {
			setSelectedGuestIds(prev => {
				const newSelected = new Set(prev)
				Array.from(newSelected).forEach(id => {
					if (!guests.some(guest => guest.id === id)) newSelected.delete(id)
				})
				return newSelected
			})
		}
	}, [guests, selectedGuestIds])

	return (
		<div className="flex flex-col h-full">
			<div className="flex items-center justify-between">
				<Link to={`/events/${eventId}`} className="flex items-center gap-1">
					<ArrowLeft01Icon className="size-4" />
					<span>back to event</span>
				</Link>

				<Link
					to={`/events/${eventId}/campaign`}
					className={buttonVariants({variant: 'primary'})}
				>
					Go to campaign
				</Link>
			</div>
			<H1 className="mb-10">Your guests</H1>
			<div className="flex items-center gap-3">
				<div className="max-w-lg grow">
					<SearchForm />
				</div>

				<GuestsBulkActions
					selectedGuestIds={selectedGuestIds}
					eventId={eventId}
				/>
			</div>
			<div className="my-8 relative flex flex-col">
				<div className="flow-root">
					<div className="inline-block min-w-full align-middle table-wrapper">
						{guests.length > 0 ? (
							<Table className="table-spacing w-full border-collapse">
								<TableHeader>
									<TableRow>
										<TableHead className="th" scope="col">
											<label htmlFor="bulk-select" className="sr-only">
												Select all
											</label>
											<input
												id="bulk-select"
												type="checkbox"
												className="absolute left-4 top-1/2 -mt-2 h-4 w-4 rounded border-gray-300 text-primary-600 focus:ring-primary-600"
												ref={checkbox}
												checked={checked}
												onChange={toggleAll}
											/>
										</TableHead>
										<TableHead className="th" scope="col">
											<span className="sr-only">Photo</span>
										</TableHead>
										<TableHead className="th" scope="col">
											Channel
										</TableHead>
										<TableHead className="th" scope="col">
											First Name
										</TableHead>
										<TableHead className="th" scope="col">
											Last Name
										</TableHead>
										<TableHead className="th" scope="col">
											Email
										</TableHead>
										<TableHead className="th" scope="col">
											Instagram
										</TableHead>
										<TableHead className="th" scope="col">
											Phone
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
										<GuestRow
											key={guest.id}
											guest={guest}
											selectedGuestIds={selectedGuestIds}
											setSelectedGuestIds={setSelectedGuestIds}
										/>
									))}
								</TableBody>
							</Table>
						) : (
							<div className="flex flex-col items-center justify-center gap-3">
								<div className="text-center">No guests found</div>
								<div className="text-center">
									Add guests from your CRM by clicking the button below
								</div>
								<Link
									to={`/contacts`}
									className={cn(
										buttonVariants({variant: 'primary'}),
										'w-max mx-auto',
									)}
								>
									Add Guests
								</Link>
							</div>
						)}
					</div>
				</div>
			</div>
		</div>
	)
}
