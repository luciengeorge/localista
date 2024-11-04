import {invariantResponse} from '@epic-web/invariant'
import {ArrowLeft01Icon, QrCodeIcon} from '@hugeicons/react'
import {Rsvp} from '@prisma/client'
import {type LoaderFunctionArgs, type MetaFunction} from '@remix-run/node'
import {Link, useLoaderData, useSearchParams} from '@remix-run/react'
import {useEffect, useState} from 'react'
import {GuestCard} from '~/components/guest_card'
import {GuestDetailsSheet} from '~/components/guest_details_sheet'
import {GuestQRScanner} from '~/components/guest_qr_scanner'
import {H1} from '~/components/h1'
import {Button} from '~/components/ui/button'
import {ScrollArea} from '~/components/ui/scroll-area'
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

export const meta: MetaFunction<typeof loader> = ({data}) => {
	return [
		{
			title: `${data?.event ? data.event.title + ' guestlist' : 'Not Found'} | Localista`,
			name: 'og:url',
			property: 'og:url',
			content: `https://app.localista.ai/events/${data?.event.id}`,
		},
	]
}

export async function loader({request, params}: LoaderFunctionArgs) {
	await requireUser(request)
	const eventId = params.id
	invariantResponse(eventId, 'Event ID is required', {status: 400})

	const event = await prisma.event.findUnique({
		where: {id: eventId},
		select: {id: true, title: true},
	})

	invariantResponse(event, 'Event not found', {status: 404})

	const guests = await prisma.guest.findMany({
		where: {eventId: eventId, rsvp: {in: [Rsvp.MAYBE, Rsvp.YES]}},
		select: {
			id: true,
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
							variants: true,
						},
					},
				},
			},
		},
	})

	const mappedGuests = guests.map(guest => {
		const checkedIn = Boolean(
			guest.eventCheckIns.find(
				checkIn => checkIn.checkedInAt && !checkIn.checkedOutAt,
			),
		)
		const checkedOut = Boolean(
			guest.eventCheckIns.find(
				checkIn => checkIn.checkedInAt && checkIn.checkedOutAt,
			),
		)
		return {
			...guest,
			pending: !checkedIn && !checkedOut,
			checkedIn,
			checkedOut,
		}
	})

	const pendingGuests = [...mappedGuests].filter(guest => guest.pending)
	const checkedInGuests = [...mappedGuests].filter(guest => guest.checkedIn)
	const checkedOutGuests = [...mappedGuests].filter(guest => guest.checkedOut)

	return {
		eventId,
		event,
		allGuests: mappedGuests,
		pendingGuests,
		checkedInGuests,
		checkedOutGuests,
	}
}

export default function GuestList() {
	const {
		event,
		eventId,
		allGuests,
		pendingGuests,
		checkedInGuests,
		checkedOutGuests,
	} = useLoaderData<typeof loader>()
	const [searchParams, setSearchParams] = useSearchParams()
	const [qrScannerOpen, setQrScannerOpen] = useState(false)

	const paramsGuestId = searchParams.get('guest')
	const initialFocusedGuest =
		allGuests.find(guest => guest.id === paramsGuestId) ?? null

	const [focusedGuest, setFocusedGuest] = useState<GuestType | null>(
		initialFocusedGuest,
	)

	const tabs = [
		{value: 'overview', label: 'Overview', guests: allGuests},
		{
			value: 'pending',
			label: 'Pending',
			guests: pendingGuests,
		},
		{
			value: 'checkedIn',
			label: 'Checked-In',
			guests: checkedInGuests,
		},
		{
			value: 'checkedOut',
			label: 'Checked-Out',
			guests: checkedOutGuests,
		},
	]

	const paramsTab = searchParams.get('tab')
	const initialTab =
		tabs.find(tab => tab.value === paramsTab)?.value ?? 'overview'
	const [currentTab, setCurrentTab] = useState(initialTab)

	useEffect(() => {
		const newSearchParams = new URLSearchParams(searchParams.toString())

		if (currentTab !== 'overview') {
			newSearchParams.set('tab', currentTab)
		} else {
			newSearchParams.delete('tab')
		}

		if (focusedGuest) {
			newSearchParams.set('guest', focusedGuest.id)
		} else {
			newSearchParams.delete('guest')
		}

		setSearchParams(newSearchParams)
	}, [currentTab, focusedGuest, searchParams, setSearchParams])

	return (
		<>
			<GuestQRScanner
				open={qrScannerOpen}
				close={() => setQrScannerOpen(false)}
			/>
			<GuestDetailsSheet
				guest={focusedGuest}
				close={() => setFocusedGuest(null)}
			/>
			<div className="space-y-3">
				<div className="flex items-center justify-between mt-3">
					<Link to={`/events/${eventId}`} className="flex items-center gap-1">
						<ArrowLeft01Icon className="size-4" />
						<span>back to event</span>
					</Link>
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
				<H1 className="mb-3">
					<div className="text-primary inline-block">{event.title}</div> | Guest
					List
				</H1>
				<h2 className="text-sm font-semibold !mt-2">
					View your guestlist for the event, check in guests & more
				</h2>
				<Tabs
					value={currentTab}
					onValueChange={setCurrentTab}
					defaultValue="overview"
					className="mx-aut flex flex-col gap-4 w-full"
				>
					<TabsList className="w-full h-fit overflow-x-scroll bg-background justify-start gap-6 sm:gap-10">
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
													'text-primary': tab.value === 'overview',
													'text-green-700': tab.value === 'checkedIn',
													'text-yellow-600': tab.value === 'pending',
												}
											: 'text-gray-500',
									)}
								>
									( {tab.guests.length} )
								</span>
							</TabsTrigger>
						))}
					</TabsList>
					{tabs.map(tab => (
						<TabsContent
							key={`${tab.value}-tab-content`}
							value={tab.value}
							className="outline-none"
						>
							{tab.guests.length > 0 ? (
								<ScrollArea className="max-h-[800px] w-full h-full">
									<div className="!grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
										{tab.guests.map(guest => (
											<GuestCard
												key={`guest-card-${guest.id}`}
												guest={guest}
												focus={() => setFocusedGuest(guest)}
												showIcons={tab.value === 'overview'}
											/>
										))}
									</div>
								</ScrollArea>
							) : (
								<p
									className="w-full rounded-lg p-2 mx-auto border border-secondary
                        text-xl text-secondary  text-center font-medium opacity-50"
								>
									{tab.value === 'overview'
										? 'No guests found'
										: `0 guests ${tab.label.toLowerCase()}`}
								</p>
							)}
						</TabsContent>
					))}
				</Tabs>
			</div>
		</>
	)
}
