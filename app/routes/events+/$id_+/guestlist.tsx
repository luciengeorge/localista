import {invariantResponse} from '@epic-web/invariant'
import {QrCodeIcon} from '@hugeicons/react'
import {Rsvp} from '@prisma/client'
import {type LoaderFunctionArgs, type MetaFunction} from '@remix-run/node'
import {
	Link,
	type ShouldRevalidateFunctionArgs,
	useLoaderData,
	useSearchParams,
} from '@remix-run/react'
import {useQueryState} from 'nuqs'

import {useEffect, useState} from 'react'
import {GuestCard} from '~/components/guest_card'
import {GuestDetailsSheet} from '~/components/guest_details_sheet/guest_details_sheet'
import {GuestQRScanner} from '~/components/guest_qr_scanner'
import {H1} from '~/components/h1'
import {SearchForm} from '~/components/search_form'
import {Button} from '~/components/ui/button'
import {ScrollArea, ScrollBar} from '~/components/ui/scroll-area'
import {Tabs, TabsContent, TabsList, TabsTrigger} from '~/components/ui/tabs'
import {
	Tooltip,
	TooltipContent,
	TooltipProvider,
	TooltipTrigger,
} from '~/components/ui/tooltip'
import {requireUser} from '~/utils/auth.server'
import {prisma} from '~/utils/db.server'
import {cn} from '~/utils/misc'

type LoaderDataType = Awaited<ReturnType<typeof loader>>
export type GuestType = LoaderDataType['allGuests'][number]

export const meta: MetaFunction<typeof loader> = ({data, matches}) => {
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
			title: `${data?.event ? data.event.title + ' guestlist' : 'Not Found'} | Localista`,
		},
		{
			name: 'og:title',
			property: 'og:title',
			content: `${data?.event ? data.event.title + ' guestlist' : 'Not Found'} | Localista`,
		},
		{
			name: 'og:url',
			property: 'og:url',
			content: `https://app.localista.ai/events/${data?.event.id}/guestlist`,
		},
	]
}

export async function loader({request, params}: LoaderFunctionArgs) {
	const {
		user: {id},
		client,
	} = await requireUser(request)
	const userId = id
	const eventId = params.id
	invariantResponse(eventId, 'Event ID is required', {status: 400})

	const event = await prisma.event.findUnique({
		where: {id: eventId, clientId: client.id},
		select: {id: true, title: true},
	})

	invariantResponse(event, 'Event not found', {status: 404})

	const guests = (
		await prisma.guest.findMany({
			where: {eventId: eventId},
			select: {
				id: true,
				rsvp: true,
				eventCheckIns: {
					where: {
						eventId: eventId,
					},
					select: {
						checkedInAt: true,
						checkedOutAt: true,
					},
				},
				contact: {
					select: {
						id: true,
						firstName: true,
						lastName: true,
						email: true,
						phone: true,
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
	).sort((a, b) =>
		`${a.contact.firstName}${a.contact.lastName}`
			.toLowerCase()
			.localeCompare(
				`${b.contact.firstName}${a.contact.lastName}`.toLowerCase(),
			),
	)

	const mappedGuests = guests.map(guest => {
		const checkedIn = Boolean(
			guest.eventCheckIns.find(
				checkIn => checkIn.checkedInAt && !checkIn.checkedOutAt,
			),
		)
		const checkedOut = Boolean(
			guest.eventCheckIns.length > 0 &&
				guest.eventCheckIns.every(
					checkIn => checkIn.checkedInAt && checkIn.checkedOutAt,
				),
		)

		return {
			...guest,
			checkedIn,
			checkedOut,
		}
	})

	const goingGuests = [...mappedGuests].filter(guest => guest.rsvp === Rsvp.YES)
	const notGoingGuests = [...mappedGuests].filter(
		guest => guest.rsvp === Rsvp.NO,
	)
	const checkedInGuests = [...mappedGuests].filter(guest => guest.checkedIn)
	const checkedOutGuests = [...mappedGuests].filter(guest => guest.checkedOut)

	return {
		userId,
		eventId,
		event,
		allGuests: mappedGuests,
		goingGuests,
		notGoingGuests,
		checkedInGuests,
		checkedOutGuests,
	}
}

export function shouldRevalidate({
	currentParams,
	nextParams,
	formMethod,
	defaultShouldRevalidate,
}: ShouldRevalidateFunctionArgs) {
	if (currentParams.id === nextParams.id && formMethod === undefined) {
		return false
	}

	return defaultShouldRevalidate
}

export default function GuestList() {
	const {
		event,
		allGuests,
		goingGuests,
		notGoingGuests,
		checkedInGuests,
		checkedOutGuests,
	} = useLoaderData<typeof loader>()
	const [guestsQuery] = useQueryState('q')
	const [searchParams, setSearchParams] = useSearchParams()
	const [qrScannerOpen, setQrScannerOpen] = useState(false)

	type Guest = (typeof allGuests)[number]
	function filterGuests(guests: Guest[], query?: string | null) {
		if (!query) return guests

		return guests.filter(guest =>
			`${guest.contact.firstName} ${guest.contact.lastName}`
				.toLowerCase()
				.includes(query.toLowerCase()),
		)
	}

	const tabs = [
		{
			value: 'invited',
			label: 'Invited',
			guests: filterGuests(allGuests, guestsQuery),
		},
		{
			value: 'going',
			label: 'Going',
			guests: filterGuests(goingGuests, guestsQuery),
		},
		{
			value: 'notGoing',
			label: 'Not Going',
			guests: filterGuests(notGoingGuests, guestsQuery),
		},
		{
			value: 'checkedIn',
			label: 'Checked-In',
			guests: filterGuests(checkedInGuests, guestsQuery),
		},
		{
			value: 'checkedOut',
			label: 'Checked-Out',
			guests: filterGuests(checkedOutGuests, guestsQuery),
		},
	]

	const paramsTab = searchParams.get('tab')
	const initialTab =
		tabs.find(tab => tab.value === paramsTab)?.value ?? 'invited'
	const [currentTab, setCurrentTab] = useState(initialTab)

	useEffect(() => {
		const newSearchParams = new URLSearchParams(searchParams.toString())

		if (currentTab !== 'invited') {
			newSearchParams.set('tab', currentTab)
		} else {
			newSearchParams.delete('tab')
		}
		setSearchParams(newSearchParams)
	}, [currentTab, searchParams, setSearchParams])

	return (
		<>
			<GuestQRScanner
				open={qrScannerOpen}
				close={() => setQrScannerOpen(false)}
			/>
			<GuestDetailsSheet />
			<div className="space-y-3">
				<div className="flex items-center justify-between mt-3">
					<h3 className="text-lg sm:text-xl">
						<Link
							to={`/events/${event.id}`}
							className="flex items-center gap-1 font-semibold text-lg"
						>
							{event.title}
						</Link>
					</h3>
					<div className="flex items-center justify-end gap-3">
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
					</div>
				</div>
				<H1>Guestlist</H1>
				<h2 className="text-sm font-semibold !mt-2">
					View your guestlist for the event, check in guests & more
				</h2>
				<SearchForm />
				<Tabs
					value={currentTab}
					onValueChange={setCurrentTab}
					defaultValue="invited"
					className="mx-auto flex flex-col gap-4 w-full h-full"
				>
					<TabsList className="w-full h-fit overflow-x-scroll scrollbar-none bg-background justify-start gap-6 sm:gap-10">
						{tabs.map(tab => (
							<TabsTrigger
								key={`${tab.value}-tab`}
								value={tab.value}
								className="border-b-4 pb-3 border-b-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none data-[state=active]:border-b-primary-500 data-[state=active]:font-semibold rounded-none outline-none flex items-center gap-x-2"
							>
								<span>{tab.label}</span>
								<span
									className={cn(
										tab.guests.length > 0
											? {
													'text-primary': tab.value === 'invited',
													'text-green-600':
														tab.value === 'going' ||
														tab.value === 'checkedIn' ||
														tab.value === 'checkedOut',
													'text-red-500': tab.value === 'notGoing',
												}
											: 'text-gray-500',
									)}
								>
									<div className="bg-secondary-100 shrink-0 min-w-5 px-1 py-1 rounded tabular-nums">
										{tab.guests.length}
									</div>
								</span>
							</TabsTrigger>
						))}
					</TabsList>
					{tabs.map(tab => (
						<TabsContent
							key={`${tab.value}-tab-content`}
							value={tab.value}
							className="outline-none h-[800px]"
						>
							{tab.guests.length > 0 ? (
								<ScrollArea className="w-full h-full overflow-y-scroll scrollbar-none">
									<ScrollBar />
									<div className="!grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
										{tab.guests.map(guest => (
											<GuestCard
												key={`guest-card-${guest.id}`}
												guest={guest}
												showIcons={tab.value === 'invited'}
											/>
										))}
									</div>
								</ScrollArea>
							) : (
								<>
									{guestsQuery ? (
										<div>
											<p className="text-center">No guests found</p>
											<p className="text-center text-xs font-light text-secondary mt-1">
												try adjusting or clearing your search query
											</p>
										</div>
									) : (
										<div>
											<p className="text-center">
												No guests {tab.label.toLowerCase()}
											</p>
											<p className="text-center text-xs font-light text-secondary mt-1">
												there are currently 0 '{tab.label.toLowerCase()}' guests
											</p>
										</div>
									)}
								</>
							)}
						</TabsContent>
					))}
				</Tabs>
			</div>
		</>
	)
}
