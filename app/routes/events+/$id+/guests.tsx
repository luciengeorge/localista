import {parseWithZod} from '@conform-to/zod'
import {invariantResponse} from '@epic-web/invariant'
import {
	Contact01Icon,
	CursorInWindowIcon,
	File02Icon,
	QrCodeIcon,
} from '@hugeicons/react'
import {Channel} from '@prisma/client'
import {
	type ActionFunctionArgs,
	type LoaderFunctionArgs,
	type MetaFunction,
} from '@remix-run/node'
import {data, Link, Outlet, useLoaderData} from '@remix-run/react'
import diff from 'arr-diff'
import {capitalCase} from 'change-case'
import {useEffect, useRef, useState} from 'react'
import {safeRedirect} from 'remix-utils/safe-redirect'
import {AddContactsSchema} from '~/components/contacts_bulk_actions'
import {EventFloatingMenu} from '~/components/event_floating_menu'
import {GuestQRScanner} from '~/components/guest_qr_scanner'
import {GuestRow} from '~/components/guest_row'
import {GuestsBulkActions} from '~/components/guests_bulk_actions'
import {H1} from '~/components/h1'
import {SearchForm} from '~/components/search_form'
import {Button, buttonVariants} from '~/components/ui/button'
import {Card, CardContent, CardFooter, CardHeader} from '~/components/ui/card'
import {
	Table,
	TableBody,
	TableHead,
	TableHeader,
	TableRow,
} from '~/components/ui/table'
import {
	Tooltip,
	TooltipContent,
	TooltipProvider,
	TooltipTrigger,
} from '~/components/ui/tooltip'
import {upsertCommunicationTask} from '~/tasks/upsert_communication_task'
import {requireUser} from '~/utils/auth.server'
import {
	createToastHeaders,
	redirectWithToast,
} from '~/utils/cookies/toast.server'
import {prisma} from '~/utils/db.server'
import {validatePostRequest} from '~/utils/forms.server'
import {cn, computeNewIds} from '~/utils/misc'

type LoaderReturnType = Awaited<ReturnType<typeof loader>>

export const handle = {
	breadcrumb: 'guests',
	actions: (data: LoaderReturnType) => [
		{
			method: 'GET',
			to: `/events/${data.event.id}/campaign`,
			label: 'Go to campaign',
			variant: 'default',
		},
	],
}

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
	const {user} = await requireUser(request)
	const eventId = params.id
	invariantResponse(eventId, 'No event id provided', {status: 400})

	const event = await prisma.event.findUnique({
		where: {id: eventId},
		select: {
			id: true,
			title: true,
			campaignSentAt: true,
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
		orderBy: [{rsvp: 'asc'}, {contact: {firstName: 'asc'}}],
	})

	return {
		guests,
		event,
		user,
	}
}

export async function action({request, params}: ActionFunctionArgs) {
	const {client} = await requireUser(request)
	const formData = await validatePostRequest(request)

	const eventId = params.id
	invariantResponse(eventId, 'No event id provided', {status: 400})

	const event = await prisma.event.findUnique({
		where: {
			id: eventId,
			clientId: client.id,
		},
		select: {
			id: true,
			title: true,
			templates: {
				select: {
					id: true,
					channel: true,
				},
			},
		},
	})
	invariantResponse(event, 'Event not found', {status: 404})

	const submission = parseWithZod(formData, {schema: AddContactsSchema})

	if (submission.status !== 'success') {
		return data({status: 'error', result: submission.reply()} as const, {
			status: submission.status === 'error' ? 400 : 200,
			headers: await createToastHeaders({
				status: 'error',
				title: 'Error',
				description: 'Something went wrong',
			}),
		})
	}

	const {ids, redirectTo} = submission.value
	const guestsPath = new RegExp(/^\/events\/(?<eventId>\w+)\/guests\/?$/)
	const guestsMatch = redirectTo?.match(guestsPath)
	const isGuestsPath = Boolean(guestsMatch)

	const contacts = await prisma.contact.findMany({
		where: {
			id: {
				in: ids,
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
				channel: Channel.EMAIL, // TODO: contact.preferredCommunicationChannel (when we support other channels),
			})),
			select: {
				id: true,
				channel: true,
			},
			skipDuplicates: true,
		})
		.catch(async e => {
			console.error(e)
			throw await redirectWithToast('/contacts', {
				status: 'error',
				title: 'Error',
				description: 'Something went wrong',
			})
		})

	if (event.templates.length > 0 && guests.length > 0) {
		void Promise.all(
			event.templates.map(template => {
				return upsertCommunicationTask.batchTrigger(
					guests
						.filter(guest => guest.channel === template.channel)
						.map(guest => ({
							payload: {
								guestId: guest.id,
								templateId: template.id,
							},
						})),
				)
			}),
		)
	}

	const toast = {
		status: guests.length === 0 ? 'info' : 'success',
		title: guests.length === 0 ? 'No contacts added' : 'Contacts added',
		description:
			guests.length === 0
				? `Contacts are already on the guest list`
				: `${guests.length} guest${guests.length === 1 ? '' : 's'} added to your ${event.title} event`,
	} as const
	if (redirectTo && isGuestsPath) {
		return await redirectWithToast(`/events/${eventId}/guests`, toast)
	} else if (redirectTo && safeRedirect(redirectTo)) {
		return await redirectWithToast(safeRedirect(redirectTo), toast)
	}

	return await redirectWithToast('/contacts', toast)
}

export default function Guests() {
	const {guests, event, user} = useLoaderData<typeof loader>()
	const [indeterminate, setIndeterminate] = useState(false)
	const [checked, setChecked] = useState(false)
	const [qrScannerOpen, setQrScannerOpen] = useState(false)
	const [selectedGuestIds, setSelectedGuestIds] = useState<string[]>([])
	const checkbox = useRef<HTMLInputElement>(null)
	const guestIds = guests.map(guest => guest.id)
	const searchParams = new URLSearchParams({
		redirectTo: `/events/${event.id}/guests`,
	})

	const flows = [
		{
			id: 'add-from-crm',
			title: 'Add from CRM',
			to: ['/contacts', searchParams.toString()].join('?'),
			cta: 'Add now',
			icon: Contact01Icon,
		},
		{
			id: 'add-from-email',
			title: 'Add manually',
			to: './new',
			cta: 'Add your first guest',
			icon: CursorInWindowIcon,
		},
		{
			id: 'upload-csv',
			title: 'Upload a CSV file',
			to: `/contacts/import?eventId=${event.id}`,
			cta: 'Upload your CSV now',
			icon: File02Icon,
		},
	]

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
			selectedGuestIds.length > 0 && selectedGuestIds.length < guests.length
		setChecked(
			diff(guestIds, [...selectedGuestIds])?.length === 0 && guests.length > 0,
		)
		setIndeterminate(isIndeterminate)
		checkbox.current.indeterminate = isIndeterminate
	}, [guestIds, guests.length, selectedGuestIds])

	useEffect(() => {
		const allSelectedInGuests = selectedGuestIds.every(id =>
			guests.some(guest => guest.id === id),
		)
		if (!allSelectedInGuests) {
			setSelectedGuestIds(prev => {
				return prev.filter(id => guests.some(guest => guest.id === id))
			})
		}
	}, [guests, selectedGuestIds])

	return (
		<>
			<div className="flex flex-col h-full grow">
				<H1 className="mb-3">Your guests</H1>
				<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
					<div className="flex flex-col sm:flex-row sm:items-center gap-3 grow">
						<div className="max-w-lg grow">
							<SearchForm />
						</div>

						<GuestsBulkActions
							selectedGuestIds={selectedGuestIds}
							eventId={event.id}
						/>
					</div>
					<TooltipProvider>
						<Tooltip>
							<TooltipTrigger asChild>
								<Button
									type="button"
									variant="ghost"
									onClick={() => setQrScannerOpen(true)}
								>
									<QrCodeIcon className="w-[32px] h-auto aspect-square text-primary" />
								</Button>
							</TooltipTrigger>
							<TooltipContent>Use Guest Pass Scanner</TooltipContent>
						</Tooltip>
					</TooltipProvider>
					<GuestQRScanner
						open={qrScannerOpen}
						close={() => setQrScannerOpen(false)}
					/>
				</div>
				<div className="my-8 relative flex flex-col grow">
					{guests.length > 0 ? (
						<div className="flow-root">
							<div className="inline-block min-w-full align-middle table-wrapper h-full">
								<Table>
									<TableHeader>
										<TableRow>
											{event.campaignSentAt ? null : (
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
											)}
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
							</div>
						</div>
					) : (
						<div className="flex flex-col items-center justify-center gap-10 grow">
							<h2 className="text-center">
								Welcome {capitalCase(user.firstName)} 👋 <br /> Let's add people
								to your guest list
							</h2>
							<div className="grid grid-cols-1 md:grid-cols-3 gap-6">
								{flows.map(flow => (
									<Card key={flow.id}>
										<CardHeader className="items-center">
											<div className="mx-auto flex size-20 flex-shrink-0 items-center justify-center rounded-full bg-background sm:mx-0">
												<flow.icon
													className="size-10 text-primary"
													aria-hidden="true"
												/>
											</div>
										</CardHeader>
										<CardContent className="flex flex-col gap-10 items-center justify-center">
											<span>{flow.title}</span>
										</CardContent>
										<CardFooter>
											<Link
												to={flow.to}
												className={cn(buttonVariants(), 'w-full')}
											>
												{flow.cta}
											</Link>
										</CardFooter>
									</Card>
								))}
							</div>
						</div>
					)}
				</div>
			</div>
			<EventFloatingMenu eventId={event.id} guestCount={guests.length} />
			<Outlet />
		</>
	)
}
